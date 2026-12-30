(function () {
  "use strict";
  const URL = "https://gzcsqwnkusvbngljqxbd.supabase.co";
  const KEY = "sb_publishable_XK17n0IGaBcn6xVb0taypg_idMgx67I";
  window.PK_SUPABASE_URL = URL;
  window.PK_SUPABASE_KEY = KEY;
  if (!window.supabase || !window.supabase.createClient) {
    console.error("PARTNERKONTOR: Supabase-Bibliothek fehlt.");
    return;
  }
  if (!window.__pkUnifiedSupabase) {
    window.__pkUnifiedSupabase = window.supabase.createClient(URL, KEY, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        storage: window.sessionStorage,
        autoRefreshToken: true
      }
    });
  }
})();
