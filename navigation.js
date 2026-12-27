(function () {
  "use strict";


  async function loadExternalNavigation(target, file, activeHref) {
    if (!target || !file) return false;
    try {
      const response = await fetch(file, { cache: "no-cache" });
      if (!response.ok) throw new Error("Navigation nicht erreichbar: " + file);
      target.innerHTML = await response.text();
      target.querySelectorAll("a[href]").forEach(link => {
        const href = link.getAttribute("href");
        if (href && activeHref && href.split("#")[0] === activeHref) {
          link.setAttribute("aria-current", "page");
        } else if (link.getAttribute("aria-current") === "page") {
          link.removeAttribute("aria-current");
        }
      });
      target.dispatchEvent(new CustomEvent("pk:navigation-loaded", { bubbles: true, detail: { file } }));
      return true;
    } catch (error) {
      console.error("PARTNERKONTOR: Externe Navigation konnte nicht geladen werden.", error);
      return false;
    }
  }

  window.pkLoadExternalNavigation = loadExternalNavigation;

  async function loadDeclaredNavigations() {
    const targets = document.querySelectorAll("[data-pk-navigation-file]");
    for (const target of targets) {
      await loadExternalNavigation(
        target,
        target.getAttribute("data-pk-navigation-file"),
        target.getAttribute("data-pk-active-href") || location.pathname.split("/").pop()
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadDeclaredNavigations, { once: true });
  } else {
    loadDeclaredNavigations();
  }

  function applyCustomerNavigation(nav, client) {
    if (!nav || nav.dataset.pkCustomerNavApplied === "true") return;
    nav.dataset.pkCustomerNavApplied = "true";

    const login = nav.querySelector('[data-nav-auth="login"], .pk-header-login');
    if (login) {
      login.textContent = "Abmelden";
      login.href = "#abmelden";
      login.setAttribute("aria-label", "Vom Kundenkonto abmelden");
      login.addEventListener("click", async function (event) {
        event.preventDefault();
        login.setAttribute("aria-busy", "true");
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) {
          login.removeAttribute("aria-busy");
          console.error("PARTNERKONTOR: Abmeldung fehlgeschlagen.", error);
          return;
        }
        window.location.href = "index.html";
      });
    }

    const member = nav.querySelector(".pk-member-link");
    if (member) {
      member.href = "customer.html";
      member.textContent = "Mein Kundenbereich";
      member.classList.remove("pk-member-link");
      member.classList.add("pk-customer-area-entry");
      member.setAttribute("data-nav-icon", "▣");
      member.setAttribute("data-role-current", "customer");
    }

    if (location.pathname.split("/").pop() === "customer.html") return;

    fetch("kunden-navigation.html", { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("Kunden-Navigation nicht erreichbar.");
        return response.text();
      })
      .then(markup => {
        const template = document.createElement("template");
        template.innerHTML = markup;
        template.content.querySelectorAll('a[href]').forEach(link => {
          if (link.getAttribute("href") === "customer.html") return;
          const href = link.getAttribute("href");
          if (nav.querySelector('a[href="' + CSS.escape(href) + '"]')) return;
          link.removeAttribute("data-role-current");
          if (href && href.split("#")[0] === location.pathname.split("/").pop()) {
            link.setAttribute("aria-current", "page");
          } else {
            link.removeAttribute("aria-current");
          }
          nav.appendChild(link);
        });
      })
      .catch(error => console.error("PARTNERKONTOR: Kundenlinks konnten nicht ergänzt werden.", error));
  }

  async function ensureSupabaseLibrary() {
    if (window.supabase && window.supabase.createClient) return true;
    if (window.__pkSupabaseLibraryLoading) return window.__pkSupabaseLibraryLoading;

    window.__pkSupabaseLibraryLoading = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-pk-supabase-library]');
      if (existing) {
        existing.addEventListener("load", () => resolve(true), { once: true });
        existing.addEventListener("error", () => reject(new Error("Supabase-Bibliothek konnte nicht geladen werden.")), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.async = true;
      script.dataset.pkSupabaseLibrary = "true";
      script.onload = () => resolve(true);
      script.onerror = () => reject(new Error("Supabase-Bibliothek konnte nicht geladen werden."));
      document.head.appendChild(script);
    });

    return window.__pkSupabaseLibraryLoading;
  }

  async function initPartnerKontorNavigation() {
    await loadDeclaredNavigations();
    try {
      await ensureSupabaseLibrary();
    } catch (error) {
      console.error("PARTNERKONTOR: Supabase-Bibliothek wurde nicht geladen.", error);
      return;
    }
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
        .select("id, first_name, last_name, display_name, customer_number, status, email, phone, postal_code")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (customerError) {
        console.error("PARTNERKONTOR: Kundenkonto konnte auf dieser Seite nicht geprüft werden.", customerError);
        return;
      }
      if (!customer || customer.status !== "active") {
        console.warn("PARTNERKONTOR: Kein aktives Kundenkonto für die Navigation erkannt.");
        return;
      }

      document.documentElement.classList.add("pk-customer-logged-in");

      // Kundenkopf wie auf customer.html: auf der Startseite dauerhaft sichtbar.
      const topbar = document.querySelector(".pk-index-partner-topbar");
      if (topbar) {
        const slogan = topbar.querySelector(".pk-index-partner-topbar-slogan");
        if (slogan) slogan.textContent = "Mein Kundenkonto";

        let account = topbar.querySelector(".pk-customer-top-account-row");
        if (!account) {
          account = document.createElement("div");
          account.className = "pk-customer-top-account-row";
          account.innerHTML = '<span class="pk-top-account-name"></span><span class="pk-top-account-email"></span><span class="pk-top-account-number"></span>';
          topbar.appendChild(account);
        }
        account.querySelector(".pk-top-account-name").textContent =
          "Willkommen " + (customer.display_name || [customer.first_name, customer.last_name].filter(Boolean).join(" "));
        account.querySelector(".pk-top-account-email").textContent = "E-Mail: " + (user.email || customer.email || "");
        account.querySelector(".pk-top-account-number").textContent = "Kundennummer: " + (customer.customer_number || "");
      }
      document.querySelectorAll('[data-pk-navigation-file="oeffentliche-navigation.html"]').forEach(nav => {
        applyCustomerNavigation(nav, client);
      });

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
