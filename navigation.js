(function () {
  "use strict";




  async function loadExternalNavigation(target, file, activeHref) {
    if (!target || !file) return false;
    try {
      if (!(await loadPkLayout())) throw new Error("Gemeinsames PK-Layout konnte nicht geladen werden.");
      const response = await fetch(file, { cache: "no-cache" });
      if (!response.ok) throw new Error("Navigation nicht erreichbar: " + file);
      const markup = await response.text();
      const template = document.createElement("template");
      template.innerHTML = markup;
      const sharedNav = template.content.querySelector(".pk-partner-sidenav");
      if (sharedNav) {
        // index.html already has its own complete page frame; import links only.
        target.replaceChildren(...Array.from(sharedNav.childNodes).map(node => node.cloneNode(true)));
      } else {
        target.innerHTML = markup;
      }
      target.querySelectorAll("a[href]").forEach(link => {
        const icon = link.getAttribute("data-nav-icon");
        if (icon && !link.querySelector(".pk-nav-icon")) {
          const iconNode = document.createElement("span");
          if (icon === "✉") {
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            svg.setAttribute("class", "pk-nav-icon pk-mail-icon");
            svg.setAttribute("viewBox", "0 0 48 36");
            svg.setAttribute("width", "16");
            svg.setAttribute("height", "12");
            svg.setAttribute("aria-hidden", "true");
            svg.setAttribute("fill", "none");
            svg.setAttribute("stroke", "#000");
            svg.setAttribute("stroke-width", "3");
            svg.setAttribute("stroke-linecap", "round");
            svg.setAttribute("stroke-linejoin", "round");
            const outline = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            outline.setAttribute("x", "3"); outline.setAttribute("y", "4");
            outline.setAttribute("width", "42"); outline.setAttribute("height", "28");
            outline.setAttribute("rx", "2");
            const flap = document.createElementNS("http://www.w3.org/2000/svg", "path");
            flap.setAttribute("d", "M4 6 L24 21 L44 6");
            svg.append(outline, flap);
            link.insertBefore(svg, link.firstChild);
          } else {
            iconNode.className = "pk-nav-icon";
            iconNode.setAttribute("aria-hidden", "true");
            iconNode.textContent = icon;
            link.insertBefore(iconNode, link.firstChild);
          }
        }
        link.removeAttribute("data-nav-icon");
        const href = link.getAttribute("href");
        if (href && activeHref && href.split("#")[0] === activeHref) {
          link.setAttribute("aria-current", "page");
        } else if (link.getAttribute("aria-current") === "page") {
          link.removeAttribute("aria-current");
        }
      });
      if (file === "partner-navigation.html" && !target.dataset.pkLogoutBound) {
        target.dataset.pkLogoutBound = "true";
        target.addEventListener("click", async function(event) {
          const button = event.target.closest("#logoutButton");
          if (!button) return;
          const client = window.__pkUnifiedSupabase;
          const status = document.getElementById("status");
          if (!client) { console.error("PARTNERKONTOR: Abmeldung nicht möglich; Supabase-Client fehlt."); return; }
          button.disabled = true;
          if (status) status.textContent = "Abmeldung wird durchgeführt ...";
          const { error: auditError } = await client.rpc("log_my_auth_event", { p_event_type: "logout" });
          if (auditError) console.error("Logout-Protokollierung fehlgeschlagen:", auditError);
          const { error: clearError } = await client.rpc("clear_current_app_session");
          if (clearError) console.error("Sitzung konnte nicht freigegeben werden:", clearError);
          const { error: logoutError } = await client.auth.signOut({ scope: "local" });
          if (logoutError) {
            if (status) status.textContent = "Abmeldung fehlgeschlagen: " + logoutError.message;
            button.disabled = false;
            return;
          }
          window.location.href = "login.html";
        });
      }
      target.dispatchEvent(new CustomEvent("pk:navigation-loaded", { bubbles: true, detail: { file } }));
      return true;
    } catch (error) {
      console.error("PARTNERKONTOR: Externe Navigation konnte nicht geladen werden.", error);
      return false;
    }
  }

  window.pkLoadExternalNavigation = loadExternalNavigation;


  // Gemeinsame Layout-Ansicht für öffentliche und Adminseiten.
  // Die rollenbezogenen Navigationen liefern weiterhin ausschließlich ihre eigenen Menüpunkte.
  let pkLayoutPromise = null;
  async function loadPkLayout() {
    if (document.body?.dataset.pkLayoutLoaded === "true") return true;
    if (!pkLayoutPromise) {
      pkLayoutPromise = (async () => {
        const response = await fetch("pk-layout.html", { cache: "no-cache" });
        if (!response.ok) throw new Error("Gemeinsames PK-Layout nicht erreichbar: " + response.status);
        const markup = await response.text();
        const parsed = new DOMParser().parseFromString(markup, "text/html");
        const layoutStyle = parsed.querySelector("#pk-layout-styles");
        if (!layoutStyle) throw new Error("Gemeinsame Layout-Regeln fehlen in pk-layout.html.");
        const styleId = "pk-layout-shared-styles";
        let style = document.getElementById(styleId);
        if (!style) {
          style = document.createElement("style");
          style.id = styleId;
          style.textContent = layoutStyle.textContent;
          document.head.appendChild(style);
        }
        document.body.classList.add("pk-layout-active");
        document.body.dataset.pkLayoutLoaded = "true";
        document.body.dataset.pkLayoutSource = "pk-layout.html";
        return true;
      })().catch(error => {
        pkLayoutPromise = null;
        console.error("PARTNERKONTOR: Gemeinsames Layout konnte nicht geladen werden.", error);
        return false;
      });
    }
    return pkLayoutPromise;
  }


  async function loadPublicShell(target, file, activeHref) {
    if (!target || !file) return false;
    // Ein Admin erhält ausschließlich die zentrale Admin-Ansicht.
    if (document.body?.dataset.pkAdminShell === "true" || document.body?.dataset.pkAdminAuto === "true") {
      target.replaceChildren();
      return false;
    }
    try {
      // Gemeinsames PK-Layout für öffentliche Seiten aktivieren.
      // Navigation und sämtliche vorhandenen Verlinkungen bleiben unverändert.
      if (!(await loadPkLayout())) throw new Error("Gemeinsames PK-Layout konnte nicht geladen werden.");
      const response = await fetch(file, { cache: "no-cache" });
      if (document.body?.dataset.pkAdminShell === "true" || document.body?.dataset.pkAdminAuto === "true") {
        target.replaceChildren();
        return false;
      }
      if (!response.ok) throw new Error("Öffentliche Navigation nicht erreichbar: " + file);
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      const sidebar = template.content.querySelector(".pk-public-sidebar");
      const topbar = template.content.querySelector(".pk-public-top");
      const overlay = template.content.querySelector(".pk-public-overlay");
      const footer = template.content.querySelector(".pk-public-footer");
      if (!sidebar || !topbar || !footer) throw new Error("Öffentliche Navigation unvollständig.");

      // Öffentliche Inhalte behalten ihre bestehenden Links; nur die gemeinsamen
      // Layout-Klassen aus customer.html werden zusätzlich verwendet.
      const sharedCssId = "pk-shared-customer-layout-css";
      if (!document.getElementById(sharedCssId)) {
        const sharedCss = document.createElement("link");
        sharedCss.id = sharedCssId;
        sharedCss.rel = "stylesheet";
        sharedCss.href = "navigation.css?v=20270101-shared-customer-layout";
        document.head.appendChild(sharedCss);
      }
      sidebar.classList.add("pk-partner-sidebar");
      const brand = sidebar.querySelector(".pk-public-sidebrand");
      if (brand) brand.classList.add("pk-partner-sidebrand");
      const nav = sidebar.querySelector(".pk-public-sidenav");
      if (nav) nav.classList.add("pk-partner-sidenav");
      topbar.classList.add("pk-partner-top");
      const slogan = topbar.querySelector(".pk-public-top-slogan");
      if (slogan) slogan.classList.add("pk-partner-top-slogan");
      const toggle = topbar.querySelector(".pk-public-menu-toggle");
      if (toggle) toggle.classList.add("pk-partner-menu-toggle");
      if (overlay) overlay.classList.add("pk-partner-overlay");
      footer.classList.add("pk-customer-footer");

      const footerTarget = document.querySelector("[data-pk-public-footer]");
      const shellNodes = [];
      if (overlay) shellNodes.push(overlay);
      shellNodes.push(sidebar, topbar);
      target.replaceWith(...shellNodes);
      if (footerTarget) footerTarget.replaceWith(footer);
      document.body.classList.add("pk-partner-shell-active");
      document.body.dataset.pkPageShell = "shared-customer";
      sidebar.querySelectorAll("a[href]").forEach(link => {
        const icon = link.getAttribute("data-nav-icon");
        if (icon === "✉") {
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("class", "pk-public-nav-icon pk-public-mail-icon pk-nav-icon");
          svg.setAttribute("viewBox", "0 0 48 36");
          svg.setAttribute("aria-hidden", "true");
          svg.setAttribute("fill", "none");
          svg.setAttribute("stroke", "#000");
          svg.setAttribute("stroke-width", "3");
          const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          rect.setAttribute("x","3"); rect.setAttribute("y","4");
          rect.setAttribute("width","42"); rect.setAttribute("height","28"); rect.setAttribute("rx","2");
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d","M4 6 L24 21 L44 6");
          svg.append(rect,path); link.insertBefore(svg,link.firstChild);
        } else if (icon) {
          const span=document.createElement("span");
          span.className="pk-public-nav-icon pk-nav-icon"; span.setAttribute("aria-hidden","true");
          span.textContent=icon; link.insertBefore(span,link.firstChild);
        }
        link.removeAttribute("data-nav-icon");
        if (link.getAttribute("href") === activeHref) link.setAttribute("aria-current","page");
      });
      const button=topbar.querySelector("#partnerMenuToggle");
      const shade=overlay;
      if (button && shade) {
        const close=()=>{
          document.body.classList.remove("pk-public-menu-open","pk-partner-menu-open");
          button.setAttribute("aria-expanded","false");
          button.setAttribute("aria-label","Menü öffnen");
          shade.hidden=true;
        };
        button.addEventListener("click",()=>{
          const open=!document.body.classList.contains("pk-public-menu-open");
          document.body.classList.toggle("pk-public-menu-open",open);
          document.body.classList.toggle("pk-partner-menu-open",open);
          button.setAttribute("aria-expanded",String(open));
          button.setAttribute("aria-label",open?"Menü schließen":"Menü öffnen");
          shade.hidden=!open;
        });
        const publicLinks=sidebar.querySelector(".pk-public-sidenav");
        if(publicLinks) publicLinks.addEventListener("click",event=>{
          if(event.target.closest("a[href]")) close();
        });
        shade.addEventListener("click",close);
        document.addEventListener("keydown",event=>{if(event.key==="Escape")close();});
      }
      document.body.classList.add("pk-public-page");
      return true;
    } catch (error) {
      console.error("PARTNERKONTOR: Öffentliche Navigation konnte nicht geladen werden.", error);
      return false;
    }
  }

  async function loadDeclaredNavigations() {
    let activeCustomer = false;
    let activeAdmin = false;
    try {
      const client = await ensureSharedSupabaseClient();
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (!sessionError && session) {
        const { data: { user }, error: userError } = await client.auth.getUser();
        if (!userError && user) {
          const { data: currentSession, error: currentSessionError } = await client.rpc("is_current_app_session");
          if (!currentSessionError && currentSession === true) {
            const { data: adminRole, error: adminRoleError } = await client.rpc("is_app_admin");
            activeAdmin = !adminRoleError && adminRole === true;
            if (activeAdmin) return;
            const { data: customer, error: customerError } = await client
              .from("customers")
              .select("id,status")
              .eq("auth_user_id", user.id)
              .maybeSingle();
            activeCustomer = !customerError && !!customer && customer.status === "active";
          }
        }
      }
    } catch (error) {
      console.warn("PARTNERKONTOR: Kundenstatus konnte vor dem Laden der Navigation nicht geprüft werden.", error);
    }

    if (!activeCustomer) {
      const publicShells = document.querySelectorAll("[data-pk-public-shell-file]");
      for (const target of publicShells) {
        await loadPublicShell(target, target.getAttribute("data-pk-public-shell-file"),
          target.getAttribute("data-pk-active-href") || location.pathname.split("/").pop());
      }
    } else {
      document.body.classList.add("pk-customer-navigation-pending");
    }

    const targets = document.querySelectorAll("[data-pk-navigation-file]");
    for (const target of targets) {
      await loadExternalNavigation(
        target,
        target.getAttribute("data-pk-navigation-file"),
        target.getAttribute("data-pk-active-href") || location.pathname.split("/").pop()
      );
    }
  }

  // Wird ausschließlich durch den zentralen Startablauf aufgerufen.
  // Kein paralleler DOMContentLoaded-Start: verhindert doppelte Seitenleisten bei Admin-Sitzungen.
  window.__pkLoadDeclaredNavigations = loadDeclaredNavigations;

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

  async function ensureSharedSupabaseClient() {
    await ensureSupabaseLibrary();
    if (window.__pkUnifiedSupabase) return window.__pkUnifiedSupabase;
    if (!window.__pkSharedSupabaseLoading) {
      window.__pkSharedSupabaseLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "supabase.js";
        script.onload = () => window.__pkUnifiedSupabase ? resolve(window.__pkUnifiedSupabase) : reject(new Error("Zentraler Supabase-Client wurde nicht erstellt."));
        script.onerror = () => reject(new Error("supabase.js konnte nicht geladen werden."));
        document.head.appendChild(script);
      });
    }
    return window.__pkSharedSupabaseLoading;
  }
  window.pkEnsureSupabaseClient = ensureSharedSupabaseClient;

  async function initPartnerKontorNavigation() {
    let client;
    try {
      client = await ensureSharedSupabaseClient();
    } catch (error) {
      console.error("PARTNERKONTOR: Zentrale Supabase-Verbindung wurde nicht geladen.", error);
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

  // Der zentrale Startablauf ruft diese Prüfung erst nach der Admin-Erkennung auf.
  window.__pkInitPartnerKontorNavigation = initPartnerKontorNavigation;
})();


/* Zentrale Kundenseiten-Navigation: einziger Aufbau fuer alle angemeldeten Kunden. */
window.__pkCentralCustomerNavigation = true;
(function(){
"use strict";
const sections=[["▦","Produkte ansehen","productCatalogCard"],["€","Mein Kontostand","walletCard"],["◇","Angebote ansehen","approvedOffersCard"],["?","Hilfe oder Leistung suchen","generalRequestCard"],["✉","Angebot anfragen","newRequestCard"],["＋","Neuen Bereich vorschlagen","businessSuggestionCard"],["▤","Meine Anfragen und Nachrichten","requestsCard"]];
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function mailIcon(){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("class","pk-nav-icon pk-mail-icon");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("width","14");s.setAttribute("height","14");s.setAttribute("aria-hidden","true");s.setAttribute("fill","none");s.setAttribute("stroke","#000000");s.setAttribute("stroke-width","1.7");s.setAttribute("stroke-linecap","round");s.setAttribute("stroke-linejoin","round");const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d","M3 5.5h18v13H3z M3.5 6l8.5 7 8.5-7");s.append(p);return s;}
function customerAreaIcon(){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("class","pk-nav-icon pk-customer-area-icon");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("width","16");s.setAttribute("height","16");s.setAttribute("aria-hidden","true");s.setAttribute("fill","none");s.setAttribute("stroke","#17364b");s.setAttribute("stroke-width","1.7");s.setAttribute("stroke-linecap","round");s.setAttribute("stroke-linejoin","round");const h=document.createElementNS("http://www.w3.org/2000/svg","circle");h.setAttribute("cx","12");h.setAttribute("cy","8");h.setAttribute("r","3.2");const b=document.createElementNS("http://www.w3.org/2000/svg","path");b.setAttribute("d","M5.5 20c.5-3.5 2.8-5.3 6.5-5.3s6 1.8 6.5 5.3");s.append(h,b);return s;}
  async function initAdminShell(){
    const body=document.body;
    if(!body||(body.dataset.pkAdminShell!=="true"&&body.dataset.pkAdminAuto!=="true")||body.dataset.pkAdminShellReady==="1")return;
    body.style.visibility="hidden";
    // Bereits durch die öffentliche/Partner-Navigation eingefügte Elemente entfernen,
    // damit niemals zwei Seitenleisten oder Kopf-/Fußbereiche übereinander liegen.
    document.querySelectorAll("[data-pk-public-shell-file], .pk-public-sidebar, .pk-public-top, .pk-public-overlay, .pk-public-footer, [data-pk-public-footer]").forEach(node => {
      if (node.matches("[data-pk-public-shell-file]")) node.replaceChildren();
      else node.remove();
    });
    document.body.classList.remove("pk-public-page", "pk-customer-navigation-pending");
    let client,user;
    try{
      // admin.html lädt den zentralen Client bereits vor navigation.js.
      // Diesen vorhandenen Client zuerst verwenden, statt unnötig die CDN-Bibliothek erneut zu prüfen.
      client=window.__pkUnifiedSupabase || await ensureSharedSupabaseClient();
      if(!client) throw new Error("Zentrale Supabase-Verbindung fehlt.");
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError||!session){window.location.replace("login.html");return;}
      const {data:userData,error:userError}=await client.auth.getUser();
      if(userError||!userData?.user){window.location.replace("login.html");return;}
      user=userData.user;
      const {data:validSession,error:validError}=await client.rpc("is_current_app_session");
      if(validError||validSession!==true){await client.auth.signOut({scope:"local"});window.location.replace("login.html");return;}
      const {data:isAdmin,error:adminError}=await client.rpc("is_app_admin");
      if(adminError||isAdmin!==true){
        body.innerHTML='<main style="max-width:680px;margin:10vh auto;padding:32px;text-align:center"><h1>Kein Adminzugriff</h1><p>Für diesen Bereich ist eine gültige Administratorberechtigung erforderlich.</p><a href="index.html">Zur Startseite</a></main>';
        body.style.visibility="visible";return;
      }
    }catch(error){
      console.error("Admin-Anmeldung konnte nicht geprüft werden:",error);
      body.innerHTML='<main style="max-width:680px;margin:10vh auto;padding:32px;text-align:center"><h1>Adminbereich nicht verfügbar</h1><p>Die Anmeldung konnte momentan nicht sicher geprüft werden. Bitte laden Sie die Seite erneut.</p></main>';
      body.style.visibility="visible";return;
    }
    if (!(await loadPkLayout())) {
      body.innerHTML='<main style="max-width:680px;margin:10vh auto;padding:32px;text-align:center"><h1>Layout nicht verfügbar</h1><p>Das gemeinsame PARTNERKONTOR-Layout konnte nicht geladen werden.</p></main>';
      body.style.visibility="visible";return;
    }
    body.dataset.pkAdminShellReady="1";
    const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
    {
      let style=document.querySelector('link[href*="navigation.css"]');
      if(!style){style=make("link");style.rel="stylesheet";document.head.appendChild(style);}
      style.href="navigation.css?v=20270101-admin-match-customer-v3";
    }
    const side=make("aside","pk-partner-sidebar");side.setAttribute("aria-label","Admin-Navigation");
    const brand=make("a","pk-partner-sidebrand");brand.href="index.html";brand.append(document.createTextNode("PARTNER"),make("span","","KONTOR"),make("i"));side.append(brand);
    const nav=make("nav","pk-partner-sidenav");nav.setAttribute("aria-label","Navigation");
    // Admin-Abmeldung an die Stelle des öffentlichen Login-Links setzen.
    const logoutNav=make("button","pk-admin-logout","Abmelden");
    logoutNav.type="button";
    logoutNav.addEventListener("click",async()=>{
      logoutNav.disabled=true;logoutNav.textContent="Abmeldung ...";
      try{await client.rpc("log_my_auth_event",{p_event_type:"logout"});}catch(error){console.warn("Abmeldeereignis:",error);}
      try{await client.rpc("clear_current_app_session");}catch(error){console.warn("Sitzung konnte serverseitig nicht gelöscht werden:",error);}
      const {error}=await client.auth.signOut({scope:"local"});
      if(error){logoutNav.disabled=false;logoutNav.textContent="Abmelden";console.error("Abmeldung fehlgeschlagen:",error);return;}
      window.location.href="login.html";
    });
    nav.append(logoutNav);
    // Vorherige Admin-Basisnavigation wiederhergestellt.
    // Die Partner-Navigation ist keine gemeinsame Layout- oder Navigationsquelle.
    try{
      const response=await fetch("oeffentliche-navigation.html",{cache:"no-cache"});
      if(!response.ok)throw new Error("Öffentliche Navigation nicht erreichbar: "+response.status);
      const html=await response.text();
      const parsed=new DOMParser().parseFromString(html,"text/html");
      const publicNav=parsed.querySelector(".pk-public-sidenav");
      if(publicNav){
        const label=make("div","pk-admin-nav-section-label","PARTNERKONTOR");
        nav.append(label);
        for(const source of publicNav.querySelectorAll("a[href]")){
          const href=(source.getAttribute("href")||"").split("?")[0];
          if(["login.html","registrierung.html","kundenregistrierung.html","partnerbewerbung.html"].includes(href))continue;
          const link=document.importNode(source,true);
          link.classList.add("pk-admin-public-link");
          const icon=link.getAttribute("data-nav-icon");
          if(icon){const iconNode=make("span","pk-nav-icon",icon);iconNode.setAttribute("aria-hidden","true");link.prepend(iconNode);}
          if(href===location.pathname.split("/").pop())link.setAttribute("aria-current","page");
          nav.append(link);
        }
      }
    }catch(error){console.error("Öffentliche Navigation im Adminbereich:",error);}
    const adminNav=document.getElementById("adminNavigation");
    if(adminNav){
      const label=make("div","pk-admin-nav-section-label","ADMINVERWALTUNG");
      nav.append(label);
      nav.append(adminNav);
      adminNav.classList.add("pk-admin-sidebar-navigation");
      adminNav.querySelectorAll("button").forEach(button=>{
        if(!button.querySelector(".pk-nav-icon")){
          const icon=make("span","pk-nav-icon","▣");icon.setAttribute("aria-hidden","true");button.prepend(icon);
        }
      });
    }
    // Zusätzliche Admin-Seiten aus der rollenbezogenen Menüdatei übernehmen.
    try{
      const response=await fetch("admin-navigation.html",{cache:"no-cache"});
      if(!response.ok)throw new Error("Admin-Menü nicht erreichbar: "+response.status);
      const parsed=new DOMParser().parseFromString(await response.text(),"text/html");
      const links=[...parsed.querySelectorAll("a[href]")].filter(a=>a.classList.contains("pk-admin-edit-link")||!["login.html","index.html","admin.html"].includes((a.getAttribute("href")||"").split("?")[0]));
      if(links.length){
        nav.append(make("div","pk-admin-nav-section-label","PLATTFORMBEREICHE"));
        for(const source of links){
          const href=(source.getAttribute("href")||"").split("?")[0];
          if(adminNav && href==="admin.html" && source.classList.contains("pk-admin-edit-link"))continue;
          const link=document.importNode(source,true);
          link.classList.add("pk-admin-extra-link");
          if(link.getAttribute("href")===location.pathname.split("/").pop())link.setAttribute("aria-current","page");
          nav.append(link);
        }
      }
    }catch(error){console.error("Admin-Menüdatei:",error);}
    side.append(nav);
    const top=make("header","pk-partner-top");
    const toggle=make("button","pk-partner-menu-toggle","☰");toggle.type="button";toggle.setAttribute("aria-label","Menü öffnen");toggle.setAttribute("aria-expanded","false");
    const title=make("div","pk-partner-top-slogan","Verwaltungsbereich");
    const spacer=make("div","pk-partner-top-spacer");
    let status=document.getElementById("status");
    if(!status){status=make("div","admin-access-status");status.id="status";status.setAttribute("role","status");}
    const meta=user.user_metadata||{};
    const displayName=meta.display_name||meta.full_name||meta.name||user.email||"Administrator";
    status.innerHTML="";
    status.append(make("strong","","Admin angemeldet als:"),make("span","",displayName),make("span","",user.email||""));
    status.classList.add("pk-admin-top-status","admin-email-only");
    top.append(title,spacer,status);
    top.prepend(toggle);
    const main=document.querySelector("body > main#pk-main-kachel");
    const footer=document.querySelector("body > footer");
    const overlay=make("div","pk-partner-overlay");
    const close=()=>{body.classList.remove("pk-partner-menu-open");toggle.setAttribute("aria-expanded","false");};
    toggle.addEventListener("click",()=>{const open=body.classList.toggle("pk-partner-menu-open");toggle.setAttribute("aria-expanded",String(open));});
    overlay.addEventListener("click",close);nav.addEventListener("click",event=>{if(event.target.closest("a,button"))close();});
    body.prepend(side,top,overlay);body.classList.add("pk-partner-shell-active");body.dataset.pkPageShell="shared-customer";
    if(main)main.classList.add("pk-admin-main");
    if(footer)footer.classList.add("pk-admin-footer");
    body.style.visibility="visible";
    const checkSession=async()=>{
      try{
        const {data:sessionData}=await client.auth.getSession();
        if(!sessionData?.session){window.location.replace("login.html");return;}
        const {data:stillValid,error}=await client.rpc("is_current_app_session");
        if(error||stillValid!==true){await client.auth.signOut({scope:"local"});window.location.replace("login.html");}
      }catch(error){console.error("Admin-Sitzungsprüfung:",error);}
    };
    window.setInterval(checkSession,10000);
  }

async function initCustomerShell(){
 const body=document.body;if(!body||body.dataset.pkCustomerView==="1"||body.dataset.pkAdminShell==="true")return;
 let client;
 try{client=await window.pkEnsureSupabaseClient();}catch(error){console.error("Zentrale Supabase-Verbindung:",error);return;}
 const {data:{session},error:se}=await client.auth.getSession();if(se||!session)return;
 const {data:{user},error:ue}=await client.auth.getUser();if(ue||!user)return;
 const {data:valid,error:ve}=await client.rpc("is_current_app_session");if(ve||valid!==true)return;
 const {data:customer,error:ce}=await client.from("customers").select("id,first_name,last_name,display_name,customer_number,status,email").eq("auth_user_id",user.id).maybeSingle();
 if(ce||!customer||customer.status!=="active")return;
 const current=location.pathname.split("/").pop()||"index.html";
 // Das gemeinsame Kundenlayout muss auch auf externen Kundenseiten geladen werden.
 const customerStyleId="pk-central-customer-navigation-css";
 if(!document.getElementById(customerStyleId)){
  const customerStyle=document.createElement("link");
  customerStyle.id=customerStyleId;
  customerStyle.rel="stylesheet";
  customerStyle.href="navigation.css?v=20261230-shared-customer-shell-4";
  document.head.appendChild(customerStyle);
 }
 const side=el("aside","pk-partner-sidebar");side.setAttribute("aria-label","Kundenbereich-Navigation");
 const brand=el("a","pk-partner-sidebrand");brand.href="index.html";brand.append(document.createTextNode("PARTNER"),el("span","","KONTOR"),el("i"));side.append(brand);
 const nav=el("nav","pk-partner-sidenav");nav.setAttribute("aria-label","Kunden-Navigation");
 const actions=el("div","pk-customer-nav-action-row");
 const logout=el("button","pk-customer-sidebar-logout","Abmelden");logout.type="button";
 logout.addEventListener("click",async()=>{logout.disabled=true;logout.textContent="Abmeldung läuft ...";await client.rpc("clear_current_app_session");const {error}=await client.auth.signOut({scope:"local"});if(!error){sessionStorage.removeItem("pk-customer-auth");location.replace("login.html");}else{logout.disabled=false;logout.textContent="Abmelden";}});
 actions.append(logout);nav.append(actions);
 const response=await fetch("kunden-navigation.html",{cache:"no-cache"});if(!response.ok)throw new Error("Kundennavigation nicht erreichbar.");
 const template=document.createElement("template");template.innerHTML=await response.text();
 template.content.querySelectorAll("a[href]").forEach(a=>{const href=a.getAttribute("href");const icon=a.getAttribute("data-nav-icon");if(icon){const iconNode=icon==="✉"?mailIcon():el("span","pk-nav-icon",icon);a.insertBefore(iconNode,a.firstChild);}a.removeAttribute("data-nav-icon");a.removeAttribute("data-role-current");if(href===current||href==="customer.html")a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 const navigationLink=template.content.querySelector('a[href="kundenmuster-navigation.html"]');if(navigationLink)navigationLink.remove();
 nav.append(template.content);
 /* Doppelte unverbundene Überschrift entfernen; den verlinkten Symbol-Button beibehalten. */
 nav.querySelectorAll("*").forEach(node=>{if(node.children.length===0&&node.textContent.trim()==="Mein Kundenbereich"&&!node.closest("a")){const parent=node.parentElement;if(parent&&parent.textContent.trim()==="Mein Kundenbereich"&&!parent.querySelector("svg,.pk-nav-icon"))parent.remove();}});
 nav.querySelectorAll("a.pk-customer-area-entry").forEach(a=>a.remove());
 /* Kein zusätzlicher Kundenbereich-Button: der verlinkte Eintrag aus kunden-navigation.html bleibt bestehen. */
 if(navigationLink){navigationLink.removeAttribute("data-nav-icon");navigationLink.removeAttribute("data-role-current");nav.append(navigationLink);}
 nav.append(el("div","pk-partner-nav-separator"));
 const functionGroup=el("div","pk-customer-function-links");functionGroup.setAttribute("aria-label","Kundenfunktionen");
 const settings=el("a","pk-customer-sidebar-settings","Einstellungen");settings.href="customer.html?einstellungen=1";settings.setAttribute("aria-label","Einstellungen öffnen");settings.setAttribute("data-customer-settings-tile","first");functionGroup.append(settings);
 sections.forEach(([icon,label,id])=>{const a=el("a");a.href="customer.html?bereich="+encodeURIComponent(id);if(current==="customer.html"&&new URLSearchParams(location.search).get("bereich")===id)a.setAttribute("aria-current","page");const iconNode=icon==="✉"?mailIcon():el("span","pk-nav-icon",icon);a.append(iconNode,document.createTextNode(label));functionGroup.append(a);});if(current==="customer.html"&&new URLSearchParams(location.search).get("einstellungen")==="1")settings.setAttribute("aria-current","page");nav.append(functionGroup);side.append(nav);
 const top=el("header","pk-partner-top");const toggle=el("button","pk-partner-menu-toggle","☰");toggle.type="button";toggle.setAttribute("aria-label","Menü öffnen");toggle.setAttribute("aria-expanded","false");
 const title=el("div","pk-partner-top-slogan","Mein Kundenkonto");const row=el("div","pk-customer-top-account-row");
 const name=(customer.display_name||[customer.first_name,customer.last_name].filter(Boolean).join(" ")||"Kunde").replace(/^Willkommen\s*/i,"").trim();
 const p1=el("p","","");p1.id="welcome";p1.append(el("strong","","Willkommen "),document.createTextNode(name));
 const p2=el("p","","");p2.id="welcomeEmail";p2.append(el("strong","","E-Mail: "),document.createTextNode((user.email||customer.email||"").replace(/^E-Mail:\\s*/i,"").trim()));
 const p3=el("p","","");p3.id="customerNumber";p3.append(el("strong","","Kundennummer: "),document.createTextNode(customer.customer_number||""));
 row.append(p1,p2,p3);top.append(toggle,title,row);
 const overlay=el("div","pk-partner-overlay");const close=()=>{body.classList.remove("pk-partner-menu-open");toggle.setAttribute("aria-expanded","false");};
 toggle.addEventListener("click",()=>{const open=body.classList.toggle("pk-partner-menu-open");toggle.setAttribute("aria-expanded",String(open));});overlay.addEventListener("click",close);
 body.prepend(side,top,overlay);body.classList.add("pk-partner-shell-active");body.dataset.pkCustomerView="1";
 let customerFooter=document.querySelector(".pk-public-footer");if(customerFooter){customerFooter.classList.add("pk-customer-footer");}else{const footerHost=document.querySelector("[data-pk-public-footer]");if(footerHost){try{const footerResponse=await fetch("oeffentliche-navigation.html",{cache:"no-cache"});if(footerResponse.ok){const footerTemplate=document.createElement("template");footerTemplate.innerHTML=await footerResponse.text();customerFooter=footerTemplate.content.querySelector(".pk-public-footer");if(customerFooter){customerFooter.classList.add("pk-customer-footer");footerHost.replaceWith(customerFooter);}}}catch(error){console.error("Kunden-Fußbereich:",error);}}}
 const product=nav.querySelector('a[data-pk-product-link]');
 if(product){const {data,error}=await client.from("customer_product_access").select("product_id,status,starts_at,expires_at").eq("customer_id",customer.id);const now=Date.now();const active=!error&&(data||[]).some(x=>x.status==="active"&&new Date(x.starts_at).getTime()<=now&&(!x.expires_at||new Date(x.expires_at).getTime()>now));product.hidden=!active;}
}
async function start(){
 try{
  if(document.body?.dataset.pkAdminShell==="true"){await initAdminShell();return;}
  const currentPage=location.pathname.split("/").pop()||"index.html";
  if(currentPage!=="customer.html"&&currentPage!=="login.html"&&document.body?.dataset.pkCustomerView!=="1"){
   try{
    if(!window.supabase||!window.supabase.createClient){
     if(window.__pkSupabaseLibraryLoading){await window.__pkSupabaseLibraryLoading;}
     else{await new Promise((resolve,reject)=>{const existing=document.querySelector('script[data-pk-supabase-library]');if(existing){existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",reject,{once:true});}else{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.async=true;script.dataset.pkSupabaseLibrary="true";script.onload=resolve;script.onerror=reject;document.head.appendChild(script);}});}
    }
    const adminClient=window.__pkUnifiedSupabase||await ensureSharedSupabaseClient();
    if(adminClient){
     const {data:{session}}=await adminClient.auth.getSession();
     if(session){
      const {data:valid}=await adminClient.rpc("is_current_app_session");
      const {data:isAdmin}=valid===true?await adminClient.rpc("is_app_admin"):{data:false};
      if(valid===true&&isAdmin===true){document.body.dataset.pkAdminAuto="true";document.body.dataset.pkAdminShell="true";await initAdminShell();return;}
     }
    }
   }catch(error){console.warn("Admin-Navigation auf dieser Seite:",error);}
  }
  // Erst nach abgeschlossener Admin-Erkennung darf eine andere Navigation starten.
  if(typeof window.__pkLoadDeclaredNavigations==="function"){
   await window.__pkLoadDeclaredNavigations();
  }
  if(typeof window.__pkInitPartnerKontorNavigation==="function"){
   await window.__pkInitPartnerKontorNavigation();
  }
  if(!window.supabase||!window.supabase.createClient){
   if(window.__pkSupabaseLibraryLoading){await window.__pkSupabaseLibraryLoading;}
   else{
    await new Promise((resolve,reject)=>{
     const existing=document.querySelector('script[data-pk-supabase-library]');
     if(existing){existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",reject,{once:true});}
     else{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.async=true;script.dataset.pkSupabaseLibrary="true";script.onload=resolve;script.onerror=reject;document.head.appendChild(script);}
    });
   }
  }
  await initCustomerShell();
 }catch(e){console.error("Zentrale Kundennavigation:",e);}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();