window.SMARTRETAIL_CONFIG = {
  apiUrl: localStorage.getItem("SMARTRETAIL_API_URL") || (
    window.location.port === "8000" ? window.location.origin : "http://127.0.0.1:8000"
  ),
  supabaseUrl: localStorage.getItem("SMARTRETAIL_SUPABASE_URL") || "",
  // Browser use only: publishable/anon key. Never place SUPABASE_SERVICE_ROLE_KEY here.
  supabaseAnonKey: localStorage.getItem("SMARTRETAIL_SUPABASE_ANON_KEY") || "",
};
