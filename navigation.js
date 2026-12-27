(function () {
  "use strict";

  async function initPartnerKontorNavigation() {
    const supabaseUrl = "https://gzcsqwnkusvbngljqxbd.supabase.co";
    const supabaseKey = "sb_publishable_XK17n0IGaBcn6xVb0taypg_idMgx67I";

    if (!window.supabase || !window.supabase.createClient) {
      console.error("PARTNERKONTOR: Supabase-Bibliothek wurde nicht geladen.");
      return;
    }

    let client;

    try {
      client = window.__pkUnifiedSupabase;

      if (!client) {
        client = window.supabase.createClient(
          supabaseUrl,
          supabaseKey,
          {
            auth: {
              persistSession: true,
              storage: window.sessionStorage,
              autoRefreshToken: true,
              detectSessionInUrl: true
            }
          }
        );

        window.__pkUnifiedSupabase = client;
      }
    } catch (error) {
      console.error("PARTNERKONTOR: Navigation konnte nicht gestartet werden.", error);
      return;
    }

    try {
      const { data: { session }, error } = await client.auth.getSession();

      if (error || !session) {
        return;
      }

      const { data: userData, error: userError } = await client.auth.getUser();

      if (userError || !userData.user) {
        return;
      }

      const user = userData.user;
      const { data: isCurrentSession, error: sessionCheckError } =
        await client.rpc("is_current_app_session");
      if (sessionCheckError || isCurrentSession !== true) return;

      const { data: customer, error: customerError } = await client
        .from("customers")
        .select("*")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (customerError || !customer) {
        return;
      }

      if (
        customer.status &&
        customer.status !== "active" &&
        customer.status !== "approved"
      ) {
        return;
      }

      document.documentElement.classList.add("pk-customer-logged-in");

      window.dispatchEvent(
        new CustomEvent("pk:customer-navigation-ready", {
          detail: {
            userId: user.id,
            customer: customer
          }
        })
      );

    } catch (error) {
      console.error("PARTNERKONTOR: Fehler bei der Navigation:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initPartnerKontorNavigation
    );
  } else {
    initPartnerKontorNavigation();
  }
})();
