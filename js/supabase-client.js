(() => {
  "use strict";
  const config = window.APP_CONFIG;
  if (!config?.SUPABASE_URL || !config?.SUPABASE_PUBLISHABLE_KEY) {
    console.error("Supabase configuration is missing.");
    return;
  }
  if (!window.supabase?.createClient) {
    console.error("Supabase JS library did not load.");
    return;
  }
  window.db = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.backendReady = true;
})();