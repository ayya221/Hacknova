const app = document.getElementById("app");
const config = window.SMARTRETAIL_CONFIG || {};
const API = config.apiUrl || "";
const supabaseClient = config.supabaseUrl && config.supabaseAnonKey && window.supabase
  ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey)
  : null;

let inventory = [
  { id:"p1", name:"Fresh Milk 1L", sku:"DAI-001", category:"Dairy", price:68, cost:52, stock:8, reorderLevel:20, expiryDate:"2026-12-21", unit:"packs" },
  { id:"p2", name:"Farm Eggs", sku:"DAI-002", category:"Dairy", price:84, cost:68, stock:26, reorderLevel:18, expiryDate:"2027-01-08", unit:"trays" },
  { id:"p3", name:"Whole Wheat Bread", sku:"BAK-001", category:"Bakery", price:45, cost:31, stock:12, reorderLevel:16, expiryDate:"2026-12-20", unit:"packs" },
  { id:"p4", name:"Fresh Tomatoes", sku:"VEG-001", category:"Vegetables", price:38, cost:24, stock:31, reorderLevel:12, expiryDate:"2026-12-24", unit:"kg" },
  { id:"p5", name:"Banana Robusta", sku:"FRU-001", category:"Fruits", price:62, cost:43, stock:18, reorderLevel:15, expiryDate:"2026-12-22", unit:"dozen" },
  { id:"p6", name:"Digestive Biscuits", sku:"SNA-001", category:"Snacks", price:30, cost:19, stock:54, reorderLevel:24, expiryDate:"2027-03-10", unit:"packs" },
  { id:"p7", name:"Basmati Rice 5kg", sku:"GRO-001", category:"Grocery", price:520, cost:420, stock:9, reorderLevel:10, expiryDate:"2027-08-14", unit:"bags" },
];
let customers = [
  {id:"c1",name:"Priya Sharma",phone:"+91 98401 22451",total_spent:12480,visits:28,last_visit:"2026-12-18",favorite_category:"Dairy"},
  {id:"c2",name:"Rahul Nair",phone:"+91 99876 11243",total_spent:8640,visits:19,last_visit:"2026-12-17",favorite_category:"Snacks"},
  {id:"c3",name:"Meera Iyer",phone:"+91 93442 77120",total_spent:4210,visits:9,last_visit:"2026-11-22",favorite_category:"Vegetables"},
  {id:"c4",name:"Arjun Das",phone:"+91 90031 65421",total_spent:2860,visits:6,last_visit:"2026-12-02",favorite_category:"Beverages"},
];
let sales = [18420,19840,17620,22450,21180,23910,26340];
let chartInstances = {};

async function api(path, options = {}) {
  if (!API) throw new Error("Python API is not configured");
  const headers = new Headers(options.headers || {});
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    if (data?.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  const response = await fetch(API + path, {...options, headers});
  if (!response.ok) {
    if (response.status === 401) throw new Error("Please sign in to continue.");
    if (response.status === 403) throw new Error("You do not have access to this resource.");
    if (response.status === 429) throw new Error("Too many requests. Please wait and try again.");
    if (response.status === 413) throw new Error("The uploaded file is too large.");
    throw new Error("The request could not be completed.");
  }
  return response.json();
}

async function loadLiveData() {
  try {
    const data = await api("/api/data");
    if (Array.isArray(data.products) && data.products.length) {
      if (data.products[0].name) {
        inventory = data.products.map(p => ({
          ...p,
          reorderLevel:p.reorder_level ?? p.reorderLevel ?? 10,
          expiryDate:p.expiry_date ?? p.expiryDate ?? "2027-01-31",
        }));
      }
    }
    if (Array.isArray(data.customers) && data.customers.length) customers = data.customers;
    if (Array.isArray(data.sales) && data.sales.length) {
      sales = data.sales.map(row => Number(row.revenue || 0));
    }
  } catch (error) {
    console.info("Using demo data:", error.message);
  }
}

async function loadSupabaseProducts() {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient.from("products").select("*");
  if (error) throw error;
  return data;
}

async function refreshSupabase() {
  await loadLiveData();
  try {
    const data = await loadSupabaseProducts();
    if (data?.length) {
      inventory = data.map(p => ({
        ...p,
        reorderLevel:p.reorder_level ?? p.reorderLevel ?? 10,
        expiryDate:p.expiry_date ?? p.expiryDate ?? "2027-01-31",
      }));
    }
  } catch (error) {
    toast("Supabase unavailable. Demo data remains visible.", "error");
  }
  route();
  toast("Data refreshed", "success");
}

function toast(message, type = "success") {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const item = document.createElement("div");
  item.className = `toast ${type === "success" ? "" : type}`;
  item.textContent = message;
  stack.appendChild(item);
  setTimeout(() => item.remove(), 3500);
}

function navItem(page, icon, label) {
  const active = location.hash === "#/" + page ? "active" : "";
  return `<button class="nav-button ${active}" onclick="go('${page}')"><span class="nav-icon">${icon}</span><span>${label}</span></button>`;
}

function shell(content) {
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="brand"><div class="brand-mark">SR</div><div><strong>SmartRetail</strong><small>Control Center</small></div></div>
        <nav class="nav">
          ${navItem("dashboard","BI","Business Pulse")}
          ${navItem("inventory","SG","Inventory")}
          ${navItem("demand","PS","Predict Smart")}
          ${navItem("customers","CC","Customer Connect")}
          ${navItem("pricing","SA","Smart Actions")}
          ${navItem("login","AC","Account")}
        </nav>
        <div class="sidebar-footer">
          <button class="account-button" onclick="go('login')"><span class="avatar">SR</span><span class="account-copy"><strong>Retail Owner</strong><small>${supabaseClient ? "Supabase connected" : "Demo workspace"}</small></span></button>
        </div>
      </aside>
      <main class="main">
        ${content}
      </main>
    </div>
    <div class="drawer-backdrop" id="drawerBackdrop" onclick="closeDrawer(event)">
      <aside class="drawer" id="drawer" onclick="event.stopPropagation()"></aside>
    </div>`;
}

window.go = page => {
  document.getElementById("sidebar")?.classList.remove("open");
  location.hash = "/" + page;
};

function metric(value,label,icon,warning=false,change="") {
  return `<article class="card metric ${warning ? "warning" : ""}">
    <div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div>
    <div class="metric-value">${value}</div>
    ${change ? `<div class="metric-change ${warning ? "" : "positive"}">${change}</div>` : ""}
  </article>`;
}

function destroyChart(name) {
  if (chartInstances[name]) {
    chartInstances[name].destroy();
    delete chartInstances[name];
  }
}

function createChart(name, canvas, type, labels, values, label) {
  destroyChart(name);
  if (!canvas || !window.Chart) return;
  chartInstances[name] = new Chart(canvas, {
    type,
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        borderColor:"#00d4ff",
        backgroundColor:type === "line" ? "rgba(0,212,255,.10)" : "#007bff",
        pointBackgroundColor:"#ffd600",
        pointBorderColor:"#05070a",
        pointRadius:type === "line" ? 4 : 0,
        fill:type === "line",
        tension:.38,
        borderWidth:2,
        borderRadius:6,
      }]
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{backgroundColor:"#161b26",titleColor:"#94a3b8",bodyColor:"#f8fafc",borderColor:"#1f2937",borderWidth:1} },
      scales:{
        x:{grid:{display:false},ticks:{color:"#94a3b8"}},
        y:{grid:{color:"#1f2937"},ticks:{color:"#94a3b8"},beginAtZero:true}
      }
    }
  });
}

function dashboard() {
  const low = inventory.filter(p => p.stock <= p.reorderLevel).length;
  const out = inventory.filter(p => p.stock <= 0).length;
  const revenue = sales.reduce((sum, value) => sum + value, 0);
  const top = [...inventory].sort((a,b) => b.stock - a.stock).slice(0,5);
  shell(`
    <header class="page-header">
      <div><p class="eyebrow">Operations overview</p><h1>Business Pulse</h1></div>
      <div class="header-actions">
        <button class="icon-button mobile-menu" onclick="toggleMenu()" title="Menu">☰</button>
        <button class="secondary-button" onclick="refreshSupabase()">↻ <span>Refresh</span></button>
      </div>
    </header>
    <div class="grid metrics">
      ${metric("₹"+revenue.toLocaleString("en-IN"),"Sales","₹",false,"↗ 12.4% this week")}
      ${metric("₹"+Math.round(revenue*.24).toLocaleString("en-IN"),"Profit","P",false,"24% margin")}
      ${metric(String(low),"Low-stock","!",true,`${out} currently out of stock`)}
      ${metric(top[0]?.name || "No products","Top product","T",false,top[0] ? `${top[0].stock} units in stock` : "Add inventory")}
    </div>
    <div class="grid two-col">
      <article class="card section">
        <div class="section-head"><div><p class="eyebrow">Revenue trend</p><h2>Weekly performance</h2></div><span class="status in-stock">Live</span></div>
        <div class="chart-wrap"><canvas id="salesChart"></canvas></div>
      </article>
      <article class="card section">
        <div class="section-head"><div><p class="eyebrow">Stock Guard</p><h2>Watchlist</h2></div><span class="status low-stock">${low} alerts</span></div>
        ${inventory.filter(p => p.stock <= p.reorderLevel).slice(0,5).map(p =>
          `<div class="recommendation"><span class="recommendation-icon">${p.stock <= 0 ? "!" : "!"}</span><div><strong>${p.name}</strong><p>${p.stock} ${p.unit} left · reorder at ${p.reorderLevel}</p></div><span class="status ${p.stock<=0?"out-stock":"low-stock"}">${p.stock<=0?"Out":"Low"}</span></div>`
        ).join("") || `<div class="empty-state">No inventory alerts</div>`}
      </article>
    </div>
  `);
  createChart("sales","salesChart","line",["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],sales.slice(-7),"Revenue");
}

window.toggleMenu = () => document.getElementById("sidebar")?.classList.toggle("open");
window.refreshSupabase = refreshSupabase;
window.go = page => {
  document.getElementById("sidebar")?.classList.remove("open");
  location.hash = "/" + page;
};

function inventoryPage() {
  shell(`
    <header class="page-header">
      <div><p class="eyebrow">Stock Control</p><h1>Inventory</h1></div>
      <div class="header-actions">
        <button class="icon-button mobile-menu" onclick="toggleMenu()">☰</button>
        <button class="secondary-button" onclick="openCsvDrawer()">⇧ <span>Import CSV</span></button>
        <button class="primary-button" onclick="openProductDrawer()">＋ <span>Add product</span></button>
      </div>
    </header>
    <div class="toolbar"><div class="search-box"><span class="search-icon">⌕</span><input id="inventorySearch" placeholder="Search product, SKU or category" oninput="filterInventory(this.value)"></div></div>
    <div class="card table-card table-wrap">
      ${inventory.length ? `<table><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Expiry</th><th>Status</th><th></th></tr></thead><tbody id="inventoryRows">${inventoryRows(inventory)}</tbody></table>` : `<div class="empty-state"><div><strong>No inventory yet</strong><p class="muted">Add a product or upload sales CSV data.</p></div></div>`}
    </div>
  `);
}

function inventoryStatus(p) {
  if (p.stock <= 0) return '<span class="status out-stock">Out of stock</span>';
  if (p.stock <= p.reorderLevel) return '<span class="status low-stock">Low stock</span>';
  return '<span class="status in-stock">In stock</span>';
}

function inventoryRows(rows) {
  return rows.map(p => `<tr>
    <td><strong>${escapeHtml(p.name)}</strong><br><span class="muted">${escapeHtml(p.sku || "")}</span></td>
    <td>${escapeHtml(p.category || "Grocery")}</td>
    <td><strong>${p.stock}</strong> <span class="muted">${escapeHtml(p.unit || "units")}</span></td>
    <td>₹${Number(p.price || 0).toLocaleString("en-IN")}</td>
    <td>${escapeHtml(p.expiryDate || p.expiry_date || "—")}</td>
    <td>${inventoryStatus(p)}</td>
    <td>${p.id && p.shop_id ? `<button class="delete-button" title="Delete" onclick="deleteProduct('${p.id}')">⌫</button>` : ""}</td>
  </tr>`).join("");
}

window.filterInventory = value => {
  const query = value.toLowerCase();
  const rows = document.getElementById("inventoryRows");
  if (!rows) return;
  const filtered = inventory.filter(p => `${p.name} ${p.category} ${p.sku}`.toLowerCase().includes(query));
  rows.innerHTML = filtered.length ? inventoryRows(filtered) : `<tr><td colspan="7"><div class="empty-state">No products match your search</div></td></tr>`;
};

window.openProductDrawer = () => {
  openDrawer("Add product", `
    <form id="productForm" class="form-grid">
      <label class="field full">Product name<input name="name" required placeholder="Fresh Milk 1L"></label>
      <label class="field">SKU<input name="sku" required placeholder="DAI-001"></label>
      <label class="field">Category<select name="category"><option>Grocery</option><option>Dairy</option><option>Vegetables</option><option>Fruits</option><option>Snacks</option><option>Bakery</option></select></label>
      <label class="field">Selling price<input name="price" type="number" step="0.01" required value="50"></label>
      <label class="field">Cost price<input name="cost" type="number" step="0.01" required value="35"></label>
      <label class="field">Opening stock<input name="stock" type="number" step="0.01" required value="20"></label>
      <label class="field">Reorder level<input name="reorder_level" type="number" step="0.01" required value="10"></label>
      <label class="field">Expiry date<input name="expiry_date" type="date" value="2027-01-31"></label>
      <label class="field">Unit<input name="unit" value="units"></label>
      <div class="drawer-actions full field"><button type="button" class="secondary-button" onclick="closeDrawer()">Cancel</button><button type="submit" class="primary-button">Save product</button></div>
    </form>
  `);
  document.getElementById("productForm").onsubmit = async event => {
    event.preventDefault();
    const record = Object.fromEntries(new FormData(event.currentTarget));
    record.price = Number(record.price); record.cost = Number(record.cost); record.stock = Number(record.stock); record.reorder_level = Number(record.reorder_level);
    try {
      if (!API) throw new Error("Python API is not configured.");
      const result = await api("/api/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(record)});
      if (result.product?.id) {
        inventory = [...inventory,{...result.product,reorderLevel:result.product.reorder_level,expiryDate:result.product.expiry_date || "2027-01-31"}];
      }
      closeDrawer(); inventoryPage(); toast("Product added successfully");
    } catch (error) { toast("Product was not saved: " + error.message,"error"); }
  };
};

window.openCsvDrawer = () => {
  openDrawer("Import CSV", `
    <label class="upload-zone" id="uploadZone"><input type="file" accept=".csv,text/csv" id="csvFile" hidden><div><strong>Drop or choose a CSV</strong><span class="muted">Use product, date and quantity columns</span></div></label>
  `);
  document.getElementById("csvFile").onchange = async event => uploadCsv(event.target.files[0]);
};

async function uploadCsv(file) {
  if (!file) return;
  if (!API) { toast("Python API is not configured.","error"); return; }
  const body = new FormData(); body.append("file",file);
  try {
    const result = await api("/api/sales/upload",{method:"POST",body});
    closeDrawer();
    await loadLiveData();
    inventoryPage();
    toast(`CSV uploaded · ${result.rows} rows processed${result.persisted ? ` · ${result.persisted} persisted` : ""}`);
  } catch (error) { toast("CSV upload failed: " + error.message,"error"); }
}

window.deleteProduct = async id => {
  openDrawer("Delete product", `<p class="muted">This removes the selected product from Supabase if persistence is configured.</p><div class="drawer-actions"><button class="secondary-button" onclick="closeDrawer()">Cancel</button><button class="primary-button" style="background:#ff5364;color:white" onclick="confirmDelete('${id}')">Delete</button></div>`);
};
window.confirmDelete = async id => {
  try {
    await api(`/api/products/${encodeURIComponent(id)}`,{method:"DELETE"});
    inventory = inventory.filter(p => p.id !== id);
    closeDrawer(); inventoryPage(); toast("Product deleted");
  } catch (error) { toast("Product could not be deleted: " + error.message,"error"); }
};

function openDrawer(title, body) {
  const backdrop = document.getElementById("drawerBackdrop");
  document.getElementById("drawer").innerHTML = `<div class="drawer-head"><h2>${title}</h2><button class="icon-button" onclick="closeDrawer()">×</button></div>${body}`;
  backdrop.classList.add("open");
}
window.closeDrawer = event => {
  if (event && event.target?.id !== "drawerBackdrop") return;
  document.getElementById("drawerBackdrop")?.classList.remove("open");
};

function demandPage() {
  shell(`
    <header class="page-header"><div><p class="eyebrow">Predict Smart</p><h1>Demand Prediction</h1></div><div class="header-actions"><button class="icon-button mobile-menu" onclick="toggleMenu()">☰</button><button class="primary-button" onclick="runForecast()">Run forecast</button></div></header>
    <div class="grid two-col" style="grid-template-columns:1.7fr .8fr">
      <article class="card section"><div class="section-head"><div><p class="eyebrow">7-day outlook</p><h2>Demand forecast</h2></div></div><div class="chart-wrap"><canvas id="forecastChart"></canvas></div></article>
      <article class="card section"><div class="section-head"><h2>Forecast queue</h2><span class="status in-stock">Ready</span></div><div id="forecastList">${inventory.slice(0,5).map(p=>`<div class="recommendation"><span class="recommendation-icon">P</span><div><strong>${p.name}</strong><p class="muted">Awaiting model run</p></div></div>`).join("")}</div></article>
    </div>
  `);
  createChart("forecast","forecastChart","line",["Day 1","Day 2","Day 3","Day 4","Day 5","Day 6","Day 7"],[38,42,40,48,46,52,56],"Projected units");
}

window.runForecast = async () => {
  const history=[38,42,40,48,46,52,56];
  const list=document.getElementById("forecastList");
  list.innerHTML = '<div class="skeleton"></div>'.repeat(4);
  const output=[];
  if (!API) {
    inventory.slice(0,5).forEach(p => {
      const forecast=Math.round(history.reduce((a,b)=>a+b,0)/history.length+4);
      output.push(`<div class="recommendation"><span class="recommendation-icon">P</span><div><strong>${p.name}</strong><p>${forecast} units · offline fallback</p></div><span class="status in-stock">72%</span></div>`);
    });
  } else {
    for (const p of inventory.slice(0,5)) {
      try {
        const r=await api("/api/forecast",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:p.name,history,current_stock:p.stock,reorder_level:p.reorderLevel})});
        output.push(`<div class="recommendation"><span class="recommendation-icon">P</span><div><strong>${p.name}</strong><p>${r.predicted_daily_units} units/day · Restock ${r.recommended_restock_units}</p></div><span class="status in-stock">${Math.round(r.confidence*100)}%</span></div>`);
      } catch (error) { output.push(`<div class="error-state">${escapeHtml(error.message)}</div>`); }
    }
  }
  list.innerHTML=output.join("") || '<div class="empty-state">No forecast data</div>';
  createChart("forecast","forecastChart","line",["Day 1","Day 2","Day 3","Day 4","Day 5","Day 6","Day 7"],history.map((v,i)=>Math.round(v+(i*.8))),"Projected units");
  toast("Forecast updated");
};

function customersPage() {
  shell(`
    <header class="page-header"><div><p class="eyebrow">Retention intelligence</p><h1>Customer Connect</h1></div><div class="header-actions"><button class="icon-button mobile-menu" onclick="toggleMenu()">☰</button><button class="primary-button" onclick="scoreCustomers()">Score churn risk</button></div></header>
    <div class="card table-card table-wrap"><table><thead><tr><th>Customer</th><th>Visits</th><th>Last visit</th><th>Spend</th><th>Segment / risk</th><th>Suggested offer</th></tr></thead><tbody id="customerRows">${customerRows(customers)}</tbody></table></div>
  `);
}
function customerRows(rows) {
  return rows.map(c => `<tr><td><strong>${escapeHtml(c.name)}</strong><br><span class="muted">${escapeHtml(c.phone || "")}</span></td><td>${c.visits}</td><td>${escapeHtml(c.last_visit || "—")}</td><td>₹${Number(c.total_spent || c.totalSpent || 0).toLocaleString("en-IN")}</td><td><span class="status ${c.churn_risk>=.55?'danger':'active'}">${escapeHtml(c.segment || "Demo")}</span></td><td>${escapeHtml(c.suggested_offer || "—")}</td></tr>`).join("");
}
window.scoreCustomers = async () => {
  let rows=customers;
  if (API) {
    try { rows=(await api("/api/customers/retention",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customers})})).customers; }
    catch(error){toast(error.message,"error");return;}
  } else {
    rows=rows.map(c=>({...c,suggested_offer:c.visits<5?"Loyalty points boost":"Free item on next purchase",churn_risk:c.visits<5?.62:.28,segment:c.visits<5?"At risk":"Active"}));
  }
  document.getElementById("customerRows").innerHTML=customerRows(rows);
  toast("Retention scores updated");
};

async function pricingPage() {
  shell(`
    <header class="page-header"><div><p class="eyebrow">Smart Actions</p><h1>Pricing & Restocking</h1></div><div class="header-actions"><button class="icon-button mobile-menu" onclick="toggleMenu()">☰</button><button class="primary-button" onclick="loadRecommendations()">Generate actions</button></div></header>
    <div class="grid two-col" style="grid-template-columns:1.1fr .9fr">
      <article class="card section"><div class="section-head"><div><p class="eyebrow">AI recommendations</p><h2>Priority actions</h2></div></div><div id="recommendations"><div class="skeleton"></div></div></article>
      <article class="card section"><div class="section-head"><h2>Margin watch</h2></div><div class="chart-wrap"><canvas id="marginChart"></canvas></div></article>
    </div>
  `);
  await loadRecommendations();
  createChart("margin","marginChart","bar",inventory.slice(0,6).map(p=>p.name.split(" ").slice(0,2).join(" ")),inventory.slice(0,6).map(p=>Math.round(((p.price-p.cost)/p.price)*100)),"Margin %");
}
window.loadRecommendations = async () => {
  const box=document.getElementById("recommendations");
  if (!box) return;
  let data=[];
  if (API) {
    try {
      const safeProducts = inventory.map(p => ({
        name:String(p.name || "Product").slice(0,150),
        stock:Number(p.stock || 0),
        reorderLevel:Number(p.reorderLevel ?? p.reorder_level ?? 10),
        reorder_level:Number(p.reorder_level ?? p.reorderLevel ?? 10),
        price:Number(p.price || 0),
        cost:Number(p.cost || 0),
      }));
      data=(await api("/api/recommendations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({products:safeProducts})})).recommendations;
    }
    catch(error){box.innerHTML=`<div class="error-state">${escapeHtml(error.message)}</div>`;return;}
  }
  if (!data.length) data=inventory.filter(p=>p.stock<=p.reorderLevel).map(p=>({title:`Restock ${p.name}`,detail:`${p.stock} units left · reorder level ${p.reorderLevel}`,priority:"high",action:"Create purchase order"}));
  box.innerHTML=data.length ? data.map(r=>`<div class="recommendation"><span class="recommendation-icon">!</span><div><strong>${escapeHtml(r.title)}</strong><p>${escapeHtml(r.detail)}</p></div><span class="status ${r.priority==="high"?"low-stock":"active"}">${escapeHtml(r.priority||"action")}</span></div>`).join("") : '<div class="empty-state">No urgent actions</div>';
};

function authPage() {
  app.innerHTML = `
    <main class="auth-page">
      <section class="auth-brand">
        <div class="brand"><div class="brand-mark">SR</div><div><strong>SmartRetail</strong><small>Control Center</small></div></div>
        <div class="auth-copy"><p class="eyebrow">Smarter decisions. Less waste.</p><h1>Run your shop with clarity.</h1><p>Forecast demand, protect margins and bring customers back from one focused workspace.</p></div>
      </section>
      <section class="auth-form-wrap"><form class="auth-form" onsubmit="submitAuth(event)">
        <div class="auth-tabs"><button type="button" id="loginTab" class="active" onclick="setAuthMode('login')">Sign in</button><button type="button" id="registerTab" onclick="setAuthMode('register')">Create account</button></div>
        <label class="field">Email address<input name="email" type="email" required placeholder="owner@shop.com"></label>
        <label class="field">Password<input name="password" type="password" minlength="6" required placeholder="Minimum 6 characters"></label>
        <p id="authError" class="error-state" style="display:none;min-height:auto;padding:10px"></p>
        <button class="primary-button" type="submit">Continue</button>
        <p class="muted" style="font-size:12px;margin-top:14px">${supabaseClient?"Supabase Auth enabled":"Demo mode: use any valid email and 6+ character password"}</p>
      </form></section>
    </main>`;
  window.authMode="login";
}
window.setAuthMode = mode => {
  window.authMode=mode;
  document.getElementById("loginTab").classList.toggle("active",mode==="login");
  document.getElementById("registerTab").classList.toggle("active",mode==="register");
};
window.submitAuth = async event => {
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  const email=form.get("email"), password=form.get("password");
  const errorBox=document.getElementById("authError");
  try {
    if (supabaseClient) {
      const result=window.authMode==="login"
        ? await supabaseClient.auth.signInWithPassword({email,password})
        : await supabaseClient.auth.signUp({email,password});
      if (result.error) throw result.error;
      if (result.data?.user) {
        const existing=await supabaseClient.from("shops").select("id").limit(1).maybeSingle();
        if (!existing.error && !existing.data) await supabaseClient.from("shops").insert({owner_id:result.data.user.id,name:"My Retail Shop"});
      }
    } else if (password.length<6) throw new Error("Password needs at least 6 characters.");
    location.hash="/dashboard";
  } catch(error) {
    errorBox.textContent=error.message;
    errorBox.style.display="block";
  }
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[char]));
}

function route() {
  const page=(location.hash.replace("#/","")||"dashboard").toLowerCase();
  if (page==="login") return authPage();
  if (page==="inventory") return inventoryPage();
  if (page==="demand") return demandPage();
  if (page==="customers") return customersPage();
  if (page==="pricing") return pricingPage();
  dashboard();
}
window.addEventListener("hashchange",route);
if (!location.hash) location.hash="/dashboard";
loadLiveData().finally(route);
