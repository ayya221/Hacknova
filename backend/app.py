import logging
import os
import time
from datetime import date
from io import BytesIO
from pathlib import Path
from typing import Annotated, Optional
from uuid import UUID

import httpx
import pandas as pd
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, field_validator

try:
    from sklearn.linear_model import Ridge
    HAS_SKLEARN = True
except Exception:
    HAS_SKLEARN = False

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("smartretail")

APP_DIR = Path(__file__).resolve().parent
ROOT_DIR = APP_DIR.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
SAMPLE_SALES_CSV = APP_DIR / "sample-sales.csv"
load_dotenv(ROOT_DIR / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
MAX_CSV_BYTES = 5 * 1024 * 1024
CSV_MIME_TYPES = {"text/csv", "application/csv", "application/vnd.ms-excel"}
security = HTTPBearer(auto_error=False)


def cors_settings():
    values = {
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:8000,http://127.0.0.1:8000,http://localhost:3000,http://127.0.0.1:3000",
        ).split(",")
        if origin.strip()
    }
    return sorted(values)


app = FastAPI(
    title="SmartRetail API",
    version="2.1",
    docs_url=None if os.getenv("DISABLE_DOCS", "true").lower() == "true" else "/docs",
    redoc_url=None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_settings(),
    allow_origin_regex=r"^https://([a-z0-9-]+\.)+(vercel\.app|netlify\.app)$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
    max_age=600,
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "connect-src 'self' https://*.supabase.co https://*.vercel.app https://*.netlify.app; "
        "font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    )
    if (
        request.url.path.startswith("/api/auth")
        or request.url.path.startswith("/api/products")
        or request.url.path in {
            "/api/sales/upload",
            "/api/customers/retention",
            "/api/data",
            "/api/supabase/status",
        }
    ):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled request error", extra={"path": request.url.path})
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ForecastRequest(StrictModel):
    name: str = Field(default="Product", min_length=1, max_length=100)
    history: list[float] = Field(min_length=1, max_length=365)
    current_stock: float = Field(default=0, ge=0, le=1000000)
    reorder_level: float = Field(default=10, ge=0, le=1000000)

    @field_validator("history")
    @classmethod
    def valid_history(cls, values):
        if any(value < 0 or value > 1000000 for value in values):
            raise ValueError("History values must be between 0 and 1000000.")
        return values


class CustomerInput(StrictModel):
    id: Optional[str] = Field(default=None, max_length=100)
    name: str = Field(min_length=1, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=40)
    favorite_category: Optional[str] = Field(default=None, max_length=40)
    visits: int = Field(default=0, ge=0, le=100000)
    last_visit: Optional[str] = Field(default=None, max_length=10)
    lastVisit: Optional[str] = Field(default=None, max_length=10)
    total_spent: float = Field(default=0, ge=0, le=100000000)
    totalSpent: float = Field(default=0, ge=0, le=100000000)


class RetentionRequest(StrictModel):
    customers: list[CustomerInput] = Field(min_length=1, max_length=100)


class ProductRequest(StrictModel):
    name: str = Field(min_length=1, max_length=150)
    sku: str = Field(min_length=1, max_length=64)
    category: str = Field(default="Grocery", max_length=40)
    price: float = Field(gt=0, le=1000000)
    cost: float = Field(ge=0, le=1000000)
    stock: float = Field(default=0, ge=0, le=1000000)
    reorder_level: float = Field(default=10, ge=0, le=1000000)
    expiry_date: Optional[str] = Field(default=None, max_length=10)
    unit: str = Field(default="units", min_length=1, max_length=20)

    @field_validator("category")
    @classmethod
    def allowed_category(cls, value):
        allowed = {"Grocery", "Dairy", "Vegetables", "Fruits", "Snacks", "Bakery", "Beverages"}
        if value not in allowed:
            raise ValueError("Unsupported category.")
        return value


class ProductUpdate(StrictModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    sku: Optional[str] = Field(default=None, min_length=1, max_length=64)
    category: Optional[str] = Field(default=None, max_length=40)
    price: Optional[float] = Field(default=None, gt=0, le=1000000)
    cost: Optional[float] = Field(default=None, ge=0, le=1000000)
    stock: Optional[float] = Field(default=None, ge=0, le=1000000)
    reorder_level: Optional[float] = Field(default=None, ge=0, le=1000000)
    expiry_date: Optional[str] = Field(default=None, max_length=10)
    unit: Optional[str] = Field(default=None, min_length=1, max_length=20)


class RecommendationProduct(StrictModel):
    name: str = Field(default="Product", max_length=150)
    stock: float = Field(default=0, ge=0, le=1000000)
    reorderLevel: float = Field(default=10, ge=0, le=1000000)
    reorder_level: float = Field(default=10, ge=0, le=1000000)
    price: float = Field(default=0, ge=0, le=1000000)
    cost: float = Field(default=0, ge=0, le=1000000)


class RecommendationRequest(StrictModel):
    products: list[RecommendationProduct] = Field(default_factory=list, max_length=500)


def moving_forecast(values: list[float]) -> dict:
    clean = [float(value) for value in values if value is not None and 0 <= float(value) <= 1000000]
    if not clean:
        return {"forecast": 0, "trend": 0, "confidence": 0}
    window = clean[-min(7, len(clean)):]
    average = sum(window) / len(window)
    trend = (window[-1] - window[0]) / max(len(window) - 1, 1)
    forecast = max(0, average + trend)
    if HAS_SKLEARN and len(clean) >= 4:
        try:
            x = [[index] for index in range(len(clean))]
            model = Ridge(alpha=1).fit(x, clean)
            model_forecast = float(model.predict([[len(clean)]])[0])
            forecast = max(0, 0.7 * forecast + 0.3 * model_forecast)
        except Exception:
            logger.exception("Demand model fallback used")
    spread = max(clean) - min(clean) if clean else 0
    confidence = round(max(0.45, min(0.92, 1 - spread / max(sum(clean) / len(clean), 1))), 2)
    return {"forecast": round(forecast, 2), "trend": round(trend, 2), "confidence": confidence}


def supabase_headers(token: Optional[str] = None):
    key = SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY
    bearer = token or SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY
    return {"apikey": key, "Authorization": f"Bearer {bearer}", "Content-Type": "application/json"}


async def verify_supabase_jwt(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
):
    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required.")
    if not SUPABASE_URL or not (SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY):
        raise HTTPException(status_code=503, detail="Authentication service unavailable.")
    token = credentials.credentials
    try:
        async with httpx.AsyncClient(timeout=6) as client:
            response = await client.get(
                f"{SUPABASE_URL}/auth/v1/user",
                headers={"Authorization": f"Bearer {token}", "apikey": SUPABASE_ANON_KEY},
            )
    except httpx.HTTPError:
        logger.exception("Supabase token verification failed")
        raise HTTPException(status_code=503, detail="Authentication service unavailable.")
    if response.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token.")
    user = response.json()
    if not user.get("id"):
        raise HTTPException(status_code=401, detail="Invalid authentication token.")
    return {"user_id": user["id"], "token": token}


async def supabase_get(table: str, query: str = "", token: Optional[str] = None):
    if not SUPABASE_URL:
        return None
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    if query:
        url += ("?" if "?" not in url else "&") + query
    async with httpx.AsyncClient(timeout=8) as client:
        response = await client.get(url, headers=supabase_headers(token))
    if response.status_code >= 400:
        logger.warning("Supabase read denied: status=%s table=%s", response.status_code, table)
        raise HTTPException(status_code=502, detail="Database request failed.")
    return response.json()


async def supabase_mutate(method: str, table: str, payload=None, query: str = "", token: Optional[str] = None):
    if not SUPABASE_URL:
        raise HTTPException(status_code=503, detail="Database unavailable.")
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    if query:
        url += ("?" if "?" not in url else "&") + query
    headers = supabase_headers(token)
    headers["Prefer"] = "return=representation"
    async with httpx.AsyncClient(timeout=8) as client:
        response = await client.request(method, url, headers=headers, json=payload)
    if response.status_code >= 400:
        logger.warning("Supabase write denied: status=%s table=%s", response.status_code, table)
        raise HTTPException(status_code=502, detail="Database request failed.")
    if response.content:
        try:
            return response.json()
        except Exception:
            return {"ok": True}
    return {"ok": True}


async def resolve_owned_shop(auth):
    if not SUPABASE_URL:
        raise HTTPException(status_code=503, detail="Database unavailable.")
    rows = await supabase_get(
        "shops",
        f"select=id&owner_id=eq.{auth['user_id']}&limit=1",
        auth["token"],
    )
    if not rows:
        raise HTTPException(status_code=403, detail="No shop is associated with this account.")
    return str(rows[0]["id"])


async def verify_owned_product(shop_id: str, product_id: str, token: str):
    try:
        UUID(product_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid product identifier.")
    rows = await supabase_get("products", f"select=id&shop_id=eq.{shop_id}&id=eq.{product_id}&limit=1", token)
    if not rows:
        raise HTTPException(status_code=403, detail="The product is not owned by this shop.")


_rate_windows = {}


def rate_limit(request: Request, limit: int, window_seconds: int):
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    key = (forwarded or request.client.host if request.client else "unknown", request.url.path)
    now = time.time()
    timestamps = [stamp for stamp in _rate_windows.get(key, []) if now - stamp < window_seconds]
    if len(timestamps) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    timestamps.append(now)
    _rate_windows[key] = timestamps


def sample_formula_safe(value):
    text = str(value)
    return "'" + text if text.startswith(("=", "+", "-", "@")) else text


def sample_sales_fallback():
    if not SAMPLE_SALES_CSV.exists():
        return {"source": "fallback", "sales": [], "products": []}
    frame = pd.read_csv(SAMPLE_SALES_CSV)
    frame["date"] = pd.to_datetime(frame["date"], errors="coerce")
    frame["_date"] = frame["date"].dt.strftime("%Y-%m-%d")
    daily = frame.groupby("_date", as_index=False).agg(revenue=("revenue", "sum"))
    daily = daily.rename(columns={"_date": "date"}).sort_values("date")
    profit = (daily["revenue"] * 0.24).round().astype(int)
    sales = [
        {"date": row["date"], "revenue": int(row["revenue"]),
         "profit": int(profit.iloc[index]), "units": 0}
        for index, row in daily.reset_index(drop=True).iterrows()
    ]
    products = (
        frame.groupby("product", as_index=False).agg(units=("quantity", "sum"))
        .sort_values("units", ascending=False)
    )
    products["product"] = products["product"].map(sample_formula_safe)
    return {"source": "sample-sales.csv", "sales": sales, "products": products.to_dict(orient="records")}


Auth = Annotated[dict, Depends(verify_supabase_jwt)]


@app.get("/api/health")
def health():
    return {"status": "ok", "sklearn_available": HAS_SKLEARN}


@app.get("/api/data")
async def live_data(auth: Auth):
    shop_id = await resolve_owned_shop(auth)
    fallback = sample_sales_fallback()
    try:
        products = await supabase_get("products", f"select=*&shop_id=eq.{shop_id}&order=name.asc", auth["token"])
        customers = await supabase_get("customers", f"select=*&shop_id=eq.{shop_id}&order=name.asc", auth["token"])
        sales = await supabase_get("sales_logs", f"select=*&shop_id=eq.{shop_id}&order=sold_at.desc&limit=100", auth["token"])
        return {"source": "supabase", "products": products or [], "customers": customers or [], "sales": sales or []}
    except HTTPException:
        logger.exception("Supabase unavailable; using CSV fallback")
        return {"source": "sample-sales.csv", "products": fallback["products"], "customers": [], "sales": fallback["sales"]}


@app.post("/api/sales/upload")
async def upload_sales(request: Request, auth: Auth, file: UploadFile = File(...)):
    rate_limit(request, limit=8, window_seconds=60)
    shop_id = await resolve_owned_shop(auth)
    filename = Path(file.filename or "").name
    if not filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted.")
    if file.content_type not in CSV_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Invalid CSV content type.")
    content = await file.read(MAX_CSV_BYTES + 1)
    if len(content) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="CSV exceeds the 5 MB upload limit.")
    try:
        frame = pd.read_csv(BytesIO(content), nrows=5000)
    except Exception:
        logger.exception("CSV parsing failed")
        raise HTTPException(status_code=400, detail="The CSV could not be processed.")
    if len(frame) == 0:
        raise HTTPException(status_code=400, detail="The CSV is empty.")
    normalized = {str(column).strip().lower().replace(" ", "_"): column for column in frame.columns}
    name_column = normalized.get("product") or normalized.get("product_name") or normalized.get("name")
    date_column = normalized.get("date") or normalized.get("sold_at")
    quantity_column = normalized.get("quantity") or normalized.get("units") or normalized.get("sales")
    if not name_column or not quantity_column:
        raise HTTPException(status_code=400, detail="CSV requires product/name and quantity/units/sales columns.")
    cleaned = frame[[name_column, quantity_column]].copy()
    cleaned.columns = ["product", "quantity"]
    cleaned["product"] = cleaned["product"].fillna("").astype(str).str.slice(0, 150)
    cleaned["product"] = cleaned["product"].map(sample_formula_safe)
    cleaned["quantity"] = pd.to_numeric(cleaned["quantity"], errors="coerce").fillna(0).clip(lower=0, upper=1000000)
    cleaned = cleaned[cleaned["product"].str.len() > 0]
    if date_column:
        cleaned["date"] = pd.to_datetime(frame.loc[cleaned.index, date_column], errors="coerce").dt.strftime("%Y-%m-%d")
    else:
        cleaned["date"] = date.today().isoformat()
    cleaned = cleaned[cleaned["date"].notna()]
    if cleaned.empty:
        raise HTTPException(status_code=400, detail="No valid sales rows were found.")
    result = cleaned.groupby(["product", "date"], as_index=False)["quantity"].sum()
    result = result.sort_values(["product", "date"]).head(5000).to_dict(orient="records")

    persisted = 0
    if SUPABASE_URL and SUPABASE_ANON_KEY:
        try:
            products = await supabase_get("products", f"select=id,name&shop_id=eq.{shop_id}", auth["token"])
            lookup = {row["name"]: row["id"] for row in (products or [])}
            payload = []
            for row in result:
                quantity = float(row["quantity"])
                payload.append({
                    "shop_id": shop_id,
                    "product_id": lookup.get(row["product"].lstrip("'")),
                    "quantity": quantity,
                    "revenue": quantity,
                    "profit": round(quantity * 0.24, 2),
                    "sold_at": f"{row['date']}T12:00:00Z",
                })
            persisted_rows = await supabase_mutate("POST", "sales_logs", payload, token=auth["token"])
            persisted = len(persisted_rows) if isinstance(persisted_rows, list) else 0
        except HTTPException:
            logger.exception("CSV Supabase persistence failed")
    return {"rows": len(cleaned), "products": int(cleaned["product"].nunique()), "data": result, "persisted": persisted}


@app.post("/api/products")
async def create_product(payload: ProductRequest, auth: Auth):
    shop_id = await resolve_owned_shop(auth)
    record = payload.model_dump()
    record["shop_id"] = shop_id
    record["expiry_date"] = record["expiry_date"] or None
    created = await supabase_mutate("POST", "products", [record], token=auth["token"])
    return {"product": created[0] if isinstance(created, list) and created else created}


@app.patch("/api/products/{product_id}")
async def update_product(product_id: str, payload: ProductUpdate, auth: Auth):
    try:
        UUID(product_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid product identifier.")
    shop_id = await resolve_owned_shop(auth)
    await verify_owned_product(shop_id, product_id, auth["token"])
    record = payload.model_dump(exclude_unset=True)
    if not record:
        raise HTTPException(status_code=400, detail="No valid fields were supplied.")
    updated = await supabase_mutate("PATCH", "products", record, f"id=eq.{product_id}&shop_id=eq.{shop_id}", auth["token"])
    return {"product": updated[0] if isinstance(updated, list) and updated else updated}


@app.delete("/api/products/{product_id}")
async def delete_product(product_id: str, auth: Auth):
    try:
        UUID(product_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid product identifier.")
    shop_id = await resolve_owned_shop(auth)
    await verify_owned_product(shop_id, product_id, auth["token"])
    await supabase_mutate("DELETE", "products", None, f"id=eq.{product_id}&shop_id=eq.{shop_id}", auth["token"])
    return {"deleted": product_id}


@app.post("/api/forecast")
def forecast(request: Request, payload: ForecastRequest, auth: Auth):
    rate_limit(request, limit=30, window_seconds=60)
    prediction = moving_forecast(payload.history)
    recommended = max(0, round(prediction["forecast"] * 7 + payload.reorder_level - payload.current_stock))
    return {
        "name": payload.name,
        "predicted_daily_units": prediction["forecast"],
        "trend": prediction["trend"],
        "confidence": prediction["confidence"],
        "recommended_restock_units": recommended,
        "forecast_days": 7,
    }


@app.post("/api/customers/retention")
def retention(request: Request, payload: RetentionRequest, auth: Auth):
    rate_limit(request, limit=30, window_seconds=60)
    today = date.today()
    scored = []
    for customer in payload.customers:
        last_visit = customer.last_visit or customer.lastVisit
        try:
            days_inactive = max(0, (today - date.fromisoformat(str(last_visit)[:10])).days) if last_visit else 30
        except Exception:
            days_inactive = 30
        visits = customer.visits
        spend = max(customer.total_spent, customer.totalSpent)
        risk = min(1, 0.03 * days_inactive + (0.45 if visits < 5 else 0) + (0.12 if spend < 1500 else 0))
        segment = "Active" if days_inactive <= 14 else "At risk" if days_inactive <= 45 else "Inactive"
        offer = "10% welcome bundle" if visits <= 2 else "Free item on next purchase" if risk >= 0.55 else "Loyalty points boost"
        scored.append({
            "name": customer.name,
            "phone": customer.phone,
            "visits": visits,
            "last_visit": last_visit,
            "total_spent": spend,
            "days_inactive": days_inactive,
            "churn_risk": round(risk, 2),
            "segment": segment,
            "suggested_offer": offer,
        })
    scored.sort(key=lambda item: item["churn_risk"], reverse=True)
    return {"customers": scored}


@app.post("/api/recommendations")
def recommendations(payload: RecommendationRequest, auth: Auth):
    output = []
    for product in payload.products:
        stock = product.stock
        reorder = product.reorderLevel
        price = product.price
        cost = product.cost
        name = product.name
        if stock <= reorder:
            output.append({"type": "restock", "title": f"Restock {name}", "detail": f"{stock:g} units left; reorder level is {reorder:g}.", "priority": "high" if stock < reorder * 0.5 else "medium", "action": "Create purchase order"})
        if price > 0 and (price - cost) / price < 0.28:
            output.append({"type": "price", "title": f"Review {name} margin", "detail": f"Current margin is {round((price-cost)/price*100)}%.", "priority": "low", "action": "Review supplier or offer"})
    return {"recommendations": output}


@app.get("/api/supabase/status")
async def supabase_status(auth: Auth):
    shop_id = await resolve_owned_shop(auth)
    if not SUPABASE_URL:
        return {"configured": False}
    try:
        await supabase_get("shops", f"select=id&id=eq.{shop_id}&limit=1", auth["token"])
        return {"configured": True, "reachable": True}
    except HTTPException:
        return {"configured": True, "reachable": False}


@app.get("/", include_in_schema=False)
async def frontend_root():
    index_file = FRONTEND_DIR / "index.html"
    if not index_file.is_file():
        raise HTTPException(status_code=503, detail="Frontend is unavailable.")
    return FileResponse(index_file, media_type="text/html")


if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=False)
