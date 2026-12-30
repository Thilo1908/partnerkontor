 

  const supabaseClient = window.__pkUnifiedSupabase;
  if (!supabaseClient) throw new Error("Zentrale Supabase-Verbindung fehlt.");

  let currentCustomer = null;
  let currentUser = null;
  let customerProductAccess = new Map();

  async function loadCustomerProductAccess() {
    customerProductAccess = new Map();
    if (!currentCustomer?.id) return;
    const { data, error } = await supabaseClient
      .from("customer_product_access")
      .select("product_id, status, starts_at, expires_at")
      .eq("customer_id", currentCustomer.id);
    if (error) {
      console.error("Produktfreischaltungen konnten nicht geladen werden:", error);
      syncCustomerProductNavigation();
      publishCustomerAccessState();
      return;
    }
    const now = Date.now();
    (data || []).forEach(row => {
      const active = row.status === "active"
        && new Date(row.starts_at).getTime() <= now
        && (!row.expires_at || new Date(row.expires_at).getTime() > now);
      customerProductAccess.set(row.product_id, { active, status: row.status });
    });
    syncCustomerProductNavigation();
    publishCustomerAccessState();
  }

  function syncCustomerProductNavigation() {
    const hasActiveProductAccess = [...customerProductAccess.values()].some(access => access.active);
    document.querySelectorAll('[data-pk-product-link]').forEach(link => {
      link.hidden = !hasActiveProductAccess;
    });
  }

  /* Zentrale Rechte-API der Kundenmusterseite. */
  function publishCustomerAccessState() {
    const customerIsActive = Boolean(currentCustomer && currentCustomer.id && currentCustomer.status === "active");
    const hasProduct = productId => Boolean(
      customerIsActive && productId && customerProductAccess.get(String(productId))?.active === true
    );
    const canAccess = requirement => {
      if (!customerIsActive) return false;
      if (!requirement || requirement === "customer") return true;
      if (requirement === "any-product") return [...customerProductAccess.values()].some(access => access.active);
      return hasProduct(requirement);
    };
    const apply = root => {
      const scope = root || document;
      scope.querySelectorAll("[data-pk-required-product]").forEach(element => {
        const allowed = hasProduct(element.getAttribute("data-pk-required-product"));
        element.hidden = !allowed;
        element.setAttribute("aria-hidden", String(!allowed));
      });
      scope.querySelectorAll("[data-pk-required-access]").forEach(element => {
        const allowed = canAccess(element.getAttribute("data-pk-required-access"));
        element.hidden = !allowed;
        element.setAttribute("aria-hidden", String(!allowed));
      });
    };
    window.PKCustomerAccess = Object.freeze({ isCustomerActive: () => customerIsActive, hasProduct, canAccess, apply });
    apply(document);
    document.dispatchEvent(new CustomEvent("pk:customer-access-ready", { detail: { customerActive: customerIsActive } }));
  }

  document.addEventListener("pk:navigation-loaded", event => {
    if (event.detail?.file === "kunden-navigation.html") {
      syncCustomerProductNavigation();
      publishCustomerAccessState();
    }
  });

  function customerProductAccessLabel(productId) {
    const access = customerProductAccess.get(productId);
    if (access?.active) return "Für dein Kundenkonto freigeschaltet";
    if (access) return "Derzeit nicht freigeschaltet";
    return "Noch keine Freischaltung hinterlegt";
  }


  async function loadCustomerSettings() {
    const toggle = document.getElementById("customerReadReceiptsToggle");
    const label = document.getElementById("customerReadReceiptsLabel");
    const message = document.getElementById("customerSettingsMessage");
    if (!toggle || !label || !message) return;

    message.textContent = "Einstellungen werden geladen ...";
    const displayNameInput = document.getElementById("customerDisplayName");
    const displayNameMessage = document.getElementById("customerDisplayNameMessage");
    if (displayNameInput) {
      const { data: savedName, error: nameError } = await supabaseClient.rpc("get_my_customer_display_name");
      if (!nameError) displayNameInput.value = savedName || [currentCustomer?.first_name, currentCustomer?.last_name].filter(Boolean).join(" ");
      else if (displayNameMessage) displayNameMessage.textContent = "Anzeigename konnte nicht geladen werden: " + nameError.message;
    }

    const { data, error } = await supabaseClient.rpc("get_my_customer_settings");
    if (error || !data || !data.length) {
      console.error("Kundeneinstellungen konnten nicht geladen werden:", error);
      message.textContent = "Lesebestätigungen konnten nicht geladen werden.";
      toggle.disabled = true;
      return;
    }
    toggle.checked = data[0].send_read_receipts !== false;
    label.textContent = toggle.checked ? "Ein" : "Aus";
    toggle.disabled = false;
    message.textContent = "Deine Einstellung wird in deinem Kundenkonto gespeichert.";
  }

  async function saveCustomerReadReceiptSetting() {
    const toggle = document.getElementById("customerReadReceiptsToggle");
    const label = document.getElementById("customerReadReceiptsLabel");
    const message = document.getElementById("customerSettingsMessage");
    if (!toggle || !label || !message) return;

    const desiredValue = toggle.checked;
    toggle.disabled = true;
    message.textContent = "Einstellung wird gespeichert ...";
    const { error } = await supabaseClient.rpc("update_my_customer_read_receipts", {
      p_send_read_receipts: desiredValue
    });
    toggle.disabled = false;

    if (error) {
      toggle.checked = !desiredValue;
      label.textContent = toggle.checked ? "Ein" : "Aus";
      message.textContent = "Speichern fehlgeschlagen: " + error.message;
      return;
    }

    label.textContent = desiredValue ? "Ein" : "Aus";
    message.textContent = desiredValue
      ? "Lesebestätigungen sind eingeschaltet."
      : "Lesebestätigungen sind ausgeschaltet.";
  }

  document.getElementById("settingsToggleButton").addEventListener("click", () => {
    const button = document.getElementById("settingsToggleButton");
    const panel = document.getElementById("customerSettingsPanel");
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
    updateCustomerReturnGreeting();
    button.textContent = open ? "Einstellungen" : "Einstellungen schließen";
  });

  document.getElementById("customerReadReceiptsToggle").addEventListener("change", saveCustomerReadReceiptSetting);

  document.getElementById("saveCustomerDisplayName").addEventListener("click", async () => {
    const input = document.getElementById("customerDisplayName");
    const message = document.getElementById("customerDisplayNameMessage");
    const button = document.getElementById("saveCustomerDisplayName");
    const value = input.value.trim();
    if (value.length < 2 || value.length > 80) {
      message.textContent = "Bitte gib einen Namen mit 2 bis 80 Zeichen ein.";
      return;
    }
    button.disabled = true;
    message.textContent = "Anzeigename wird gespeichert ...";
    const { data, error } = await supabaseClient.rpc("update_my_customer_display_name", { p_display_name: value });
    button.disabled = false;
    if (error) {
      message.textContent = "Speichern fehlgeschlagen: " + error.message;
      return;
    }
    currentCustomer.display_name = data || value;
    message.textContent = "Anzeigename wurde gespeichert.";
    document.getElementById("welcome").textContent = (data || value);
    document.getElementById("welcomeEmail").textContent = (currentUser?.email || currentCustomer?.email || "");
  });

  let latestUnreadInquiryIds = [];

  function updateUnreadCircle(rows) {
    const badge = document.getElementById("pkUnreadCircle");
    const count = document.getElementById("pkUnreadCount");
    if (!badge || !count) return;
    const unreadRows = (rows || []).filter(row => Number(row.unread_count || 0) > 0);
    latestUnreadInquiryIds = unreadRows.map(row => row.inquiry_id);
    const total = unreadRows.reduce((sum, row) => sum + Number(row.unread_count || 0), 0);
    count.textContent = total > 99 ? "99+" : String(total);
    // Button und goldener Zählerkreis bleiben dauerhaft sichtbar, auch bei 0.
    badge.hidden = false;
    count.hidden = false;
    badge.setAttribute("aria-label", total > 0
      ? total + " ungelesene Nachrichten oder Meldungen anzeigen"
      : "Nachrichten und Meldungen anzeigen");
  }

  const customerSectionIds = ["productCatalogCard", "walletCard", "approvedOffersCard", "generalRequestCard", "newRequestCard", "businessSuggestionCard", "requestsCard"];
  function updateCustomerReturnGreeting() {
    const greeting = document.getElementById("customerReturnGreeting");
    const settingsPanel = document.getElementById("customerSettingsPanel");
    const settingsOpen = !!(settingsPanel && !settingsPanel.hidden);
    const customerContentOpen = customerSectionIds.some(id => {
      const section = document.getElementById(id);
      return !!(section && !section.hidden);
    });
    // Die Begrüßung erscheint nur in der normalen Kontoübersicht.
    if (greeting) greeting.hidden = settingsOpen || customerContentOpen;
  }
  function closeCustomerSettings() {
    const panel = document.getElementById("customerSettingsPanel");
    const button = document.getElementById("settingsToggleButton");
    if (panel) panel.hidden = true;
    if (button) {
      button.setAttribute("aria-expanded", "false");
      button.textContent = "Einstellungen";
    }
  }
  function closeCustomerSections() {
    customerSectionIds.forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; });
    document.querySelectorAll(".customer-section-button").forEach(button => {
      button.setAttribute("aria-expanded", "false");
      button.removeAttribute("aria-current");
    });
  }
  function showCustomerSection(sectionId, scroll = true) {
    if (!customerSectionIds.includes(sectionId)) return;
    const target = document.getElementById(sectionId);
    const wasOpen = target && !target.hidden;
    closeCustomerSettings();
    // Beim Wechsel zu einem Kunden-Unterbereich ist nicht "Einstellungen" aktiv.
    const sidebarCustomerLink = document.querySelector('.pk-partner-sidenav a[aria-current="page"], .pk-partner-sidenav a[href="customer.html"]');
    const sidebarSettingsButton = document.querySelector('.pk-partner-sidenav .pk-customer-sidebar-settings');
    if (sidebarSettingsButton) {
      sidebarSettingsButton.classList.remove('is-active');
      sidebarSettingsButton.removeAttribute('aria-current');
      sidebarSettingsButton.setAttribute('aria-expanded', 'false');
    }
    if (sidebarCustomerLink) sidebarCustomerLink.setAttribute('aria-current', 'page');
    closeCustomerSections();
    if (target && !wasOpen) {
      target.hidden = false;
      const button = document.querySelector('.customer-section-button[data-section="' + sectionId + '"]');
      if (button) {
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-current", "page");
      }
      if (scroll) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    updateCustomerReturnGreeting();
  }
  document.querySelectorAll(".customer-section-button").forEach(button => {
    button.addEventListener("click", () => showCustomerSection(button.dataset.section, false));
  });

  // Beim Öffnen des Kundenbereichs bleiben alle Inhaltsbereiche geschlossen.
  closeCustomerSections();
  updateCustomerReturnGreeting();

  // Kundenfunktionen können von jeder Kundenseite über customer.html?bereich=... geöffnet werden.
  const requestedCustomerSection = new URLSearchParams(location.search).get("bereich");
  if (requestedCustomerSection && customerSectionIds.includes(requestedCustomerSection)) {
    showCustomerSection(requestedCustomerSection, false);
  }
  if (new URLSearchParams(location.search).get("einstellungen") === "1") {
    const settingsButton = document.getElementById("settingsToggleButton");
    if (settingsButton) settingsButton.click();
  }

  document.getElementById("pkUnreadCircle").addEventListener("click", async () => {
    if (document.getElementById("requestsCard").hidden) showCustomerSection("requestsCard", true);
    const targetId = latestUnreadInquiryIds[0];
    const selector = document.getElementById("customerRequestSelector");
    if (!selector || !targetId) {
      await loadRequests();
    }
    const refreshedSelector = document.getElementById("customerRequestSelector");
    if (refreshedSelector && targetId) {
      refreshedSelector.value = targetId;
      refreshedSelector.dispatchEvent(new Event("change"));
      const target = document.querySelector('.request-item[data-inquiry-id="' + targetId + '"]');
      if (target) target.open = true;
    }
  });

  // Ungelesene Chatnachrichten anzeigen.
  async function refreshUnreadCircle() {
    const { data: messageRows, error: messageError } = await supabaseClient.rpc("get_my_unread_message_counts");
    if (messageError) console.error("Ungelesene Chatnachrichten konnten nicht geladen werden:", messageError);
    const counts = new Map();
    (messageRows || []).forEach(row => counts.set(row.inquiry_id, (counts.get(row.inquiry_id) || 0) + Number(row.unread_count || 0)));
    const combined = [...counts.entries()].map(([inquiry_id, unread_count]) => ({ inquiry_id, unread_count }));
    updateUnreadCircle(combined);
    return combined;
  }

  function showMessageNotice(text) {
    let notice = document.getElementById("messageNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "messageNotice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      notice.style.cssText = "position:fixed;right:18px;top:18px;z-index:9999;max-width:min(360px,calc(100vw - 36px));padding:12px 16px;background:#eaf4fb;color:#17344d;border:1px solid #c9b47e;border-radius:9px;box-shadow:0 4px 18px #17344d22;font-weight:600;display:none";
      document.body.appendChild(notice);
    }
    notice.textContent = text;
    notice.style.display = "block";
    window.clearTimeout(window.__pkMessageNoticeTimer);
    window.__pkMessageNoticeTimer = window.setTimeout(() => {
      notice.style.display = "none";
    }, 6500);
  }

  async function loadCustomer() {
    const welcome = document.getElementById("welcome");
    const customerNumberElement =
      document.getElementById("customerNumber");

    // Nach einem Seiten-Neuladen zuerst die gespeicherte Anmeldung erneuern.
    // Dadurch wird die Kundenabfrage nicht mit einer veralteten Session-ID gestartet.
    const settingsPanel = document.getElementById("customerSettingsPanel");
    const settingsButton = document.getElementById("settingsToggleButton");
    if (settingsPanel) settingsPanel.hidden = true;
    if (settingsButton) {
      settingsButton.setAttribute("aria-expanded", "false");
      settingsButton.textContent = "Einstellungen";
    }
    closeCustomerSections();

    // Zuerst die vorhandene Anmeldung lesen. Ein fehlgeschlagener Refresh
    // darf eine weiterhin gültige gespeicherte Sitzung nicht verwerfen.
    let { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    let session = sessionData?.session || null;

    if (!sessionError && session) {
      let { data: verifiedData, error: verifiedError } =
        await supabaseClient.auth.getUser();

      // Nur wenn die Serverprüfung fehlschlägt, die Sitzung erneuern.
      if (verifiedError || !verifiedData?.user) {
        const { data: refreshedData, error: refreshError } =
          await supabaseClient.auth.refreshSession();

        if (!refreshError && refreshedData?.session) {
          session = refreshedData.session;
          const verification = await supabaseClient.auth.getUser();
          verifiedData = verification.data;
          verifiedError = verification.error;
        }
      }

      if (verifiedError || !verifiedData?.user) {
        session = null;
        sessionError = verifiedError;
      } else {
        session = { ...session, user: verifiedData.user };
      }
    }

    if (sessionError || !session) {
      console.error("Kundenanmeldung konnte nicht wiederhergestellt werden:", sessionError);
      window.location.href = "login.html";
      return;
    }

    
    // Aktive Anmeldung prüfen und ersetzte Kundensitzungen laufend erkennen.
    const { data: currentSession, error: currentSessionError } =
      await supabaseClient.rpc("is_current_app_session");
    if (currentSessionError || currentSession !== true) {
      console.warn("Kundensitzung ist nicht mehr aktuell:", currentSessionError);
      await supabaseClient.auth.signOut({ scope: "local" });
      window.location.replace("login.html");
      return;
    }

    // Ersetzte Kundensitzungen wie im Partnerbereich laufend erkennen.
    if (!window.__pkCustomerSessionMonitorStarted) {
      window.__pkCustomerSessionMonitorStarted = true;
      let customerSessionCheckRunning = false;
      const pruefeAktuelleKundensitzung = async () => {
        if (customerSessionCheckRunning || document.visibilityState === "hidden") return;
        customerSessionCheckRunning = true;
        try {
          const { data: current, error: checkError } =
            await supabaseClient.rpc("is_current_app_session");
          if (checkError || current !== true) {
            window.clearInterval(window.__pkCustomerSessionMonitor);
            const customerShell = document.querySelector(".customer-shell");
            if (customerShell) customerShell.hidden = true;
            await supabaseClient.auth.signOut({ scope: "local" });
            window.location.replace("login.html");
          }
        } catch (checkError) {
          console.error("Kunden-Sitzungsprüfung fehlgeschlagen:", checkError);
        } finally {
          customerSessionCheckRunning = false;
        }
      };
      window.__pkCustomerSessionMonitor =
        window.setInterval(pruefeAktuelleKundensitzung, 10000);
      const pruefeBeimZurueckkehren = () => {
        if (document.visibilityState === "visible") pruefeAktuelleKundensitzung();
      };
      document.addEventListener("visibilitychange", pruefeBeimZurueckkehren);
      window.addEventListener("focus", pruefeAktuelleKundensitzung);
      window.addEventListener("pageshow", pruefeAktuelleKundensitzung);
    }

    const headerLoginLink = document.getElementById("headerLoginLink");
    const headerLogoutButton = document.getElementById("logoutButton");
    if (headerLoginLink) headerLoginLink.style.display = "none";
    if (headerLogoutButton) headerLogoutButton.style.display = "inline-flex";

const user = session.user;

    const { data: customer, error } = await supabaseClient
      .from("customers")
      .select("id, first_name, last_name, display_name, customer_number, status, email, phone, postal_code")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (error) {
      welcome.textContent =
        "Kundenkonto konnte nicht geladen werden.";
      console.error("Kundenabfrage fehlgeschlagen:", error);
      return;
    }

    if (!customer) {
      welcome.textContent =
        "Es wurde kein Kundenkonto gefunden.";
      return;
    }

    // KUNDENZUGANG PRÜFEN
    // Aktive Kunden erhalten sofort Zugang.

    if (customer.status !== "active") {
      welcome.textContent =
        "Dein Kundenkonto ist noch nicht aktiv.";
      return;
    }

    currentCustomer = customer;
    currentUser = user;


    // Nur tatsächlich vorhandene Partnerkonten zur Auswahl anbieten.
    const partnerChoiceLabel = document.getElementById("delPartnerChoiceLabel");
    const partnerChoice = document.getElementById("delPartnerChoice");
    const partnerReasonWrap = document.getElementById("delPartnerReasonWrap");
    const { data: linkedPartner, error: linkedPartnerError } = await supabaseClient
      .from("partners")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (linkedPartnerError) {
      console.error("Verknüpftes Partnerkonto konnte nicht geprüft werden:", linkedPartnerError);
      if (partnerChoiceLabel) partnerChoiceLabel.style.display = "none";
      if (partnerChoice) partnerChoice.checked = false;
      if (partnerReasonWrap) partnerReasonWrap.hidden = true;
    } else if (linkedPartner) {
      if (partnerChoiceLabel) partnerChoiceLabel.style.display = "block";
    } else {
      if (partnerChoiceLabel) partnerChoiceLabel.style.display = "none";
      if (partnerChoice) partnerChoice.checked = false;
      if (partnerReasonWrap) partnerReasonWrap.hidden = true;
    }

    await loadCustomerProductAccess();
    await loadCustomerSettings();

    welcome.textContent =
      (customer.display_name || [customer.first_name, customer.last_name].filter(Boolean).join(" "));
    document.getElementById("welcomeEmail").textContent = (user.email || customer.email || "");

    customerNumberElement.textContent = customer.customer_number;

    // Die E-Mail-Adresse wird ausschließlich im persönlichen Profil angezeigt.
    document.getElementById("customerEmail").textContent = "";
    document.getElementById("customerProfileEmail").value =
      customer.email || user.email || "";

    await loadWallet();
    await loadCustomerPlans();
    await loadRequests();
    await loadGeneralRequestBusinessAreas();
    await loadApprovedOffers();
    await loadPublishedProducts();
    closeCustomerSections();
    const requestedSection = new URLSearchParams(window.location.search).get("open");
    if (requestedSection === "tarife") {
      showCustomerSection("walletCard", false);
      document.getElementById("subscriptionCard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Ausschließlich veröffentlichte Produkte anzeigen; getrennt von user_offers.
  let publishedProductsCache = [];
  let publishedPartnerNames = {};

  function productPriceLabel(product) {
    if (product.price_type === "fixed" && product.price != null) {
      return Number(product.price).toLocaleString("de-DE", {style:"currency",currency:product.currency || "EUR"});
    }
    return product.price_type === "negotiable" ? "Verhandlungsbasis" : "Preis auf Anfrage";
  }

  function showProductDetails(productId) {
    const product = publishedProductsCache.find(item => item.id === productId);
    const panel = document.getElementById("productDetailPanel");
    const gallery = document.getElementById("productDetailGallery");
    const content = document.getElementById("productDetailContent");
    if (!product) return;

    document.getElementById("productDetailTitle").textContent = product.title || "Produktdetails";
    gallery.replaceChildren();
    content.replaceChildren();
    const images = (product.partner_product_images || []).slice()
      .sort((a,b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
    images.forEach(imageRow => {
      const { data } = supabaseClient.storage.from("partner-product-images").getPublicUrl(imageRow.storage_path);
      if (!data?.publicUrl) return;
      const img = document.createElement("img");
      img.src = data.publicUrl;
      img.alt = imageRow.alt_text || product.title || "Produktbild";
      img.loading = "lazy";
      gallery.appendChild(img);
    });

    const area = document.createElement("p");
    area.className = "product-catalog-meta";
    area.textContent = "Geschäftsbereich: " + (product.category || "Nicht angegeben");
    const price = document.createElement("p");
    price.className = "product-catalog-price";
    price.textContent = "Preis: " + productPriceLabel(product);
    const availability = document.createElement("p");
    availability.className = "product-catalog-meta";
    const labels = {available:"Verfügbar",on_request:"Auf Anfrage",unavailable:"Derzeit nicht verfügbar"};
    availability.textContent = "Verfügbarkeit: " + (labels[product.availability_status] || product.availability_status || "Nicht angegeben");
    const descriptionHeading = document.createElement("h4");
    descriptionHeading.textContent = "Produktbeschreibung";
    const description = document.createElement("p");
    description.className = "product-catalog-description";
    description.textContent = product.description || "Keine Beschreibung vorhanden.";
    const provider = document.createElement("div");
    provider.className = "product-detail-provider";
    const providerName = publishedPartnerNames[product.partner_id];
    provider.textContent = providerName
      ? "Anbieter: " + providerName
      : "Anbieter: geprüfter PARTNERKONTOR-Partner";
    const accessStatus = document.createElement("p");
    accessStatus.className = "product-catalog-meta";
    accessStatus.textContent = "Freischaltung: " + customerProductAccessLabel(product.id);
    content.append(area, price, availability, descriptionHeading, description, provider, accessStatus);

    const inquiryBox = document.createElement("div");
    inquiryBox.className = "product-inquiry-box";
    inquiryBox.style.cssText = "margin-top:16px;padding:14px;border:1px solid #c9a65b;border-radius:9px;background:#f4f9fc";
    const inquiryHeading = document.createElement("h4");
    inquiryHeading.textContent = "Dieses Produkt anfragen";
    const inquiryHint = document.createElement("p");
    inquiryHint.className = "muted";
    inquiryHint.textContent = "Deine Anfrage wird direkt dem Anbieter dieses Produkts zugeordnet. Die Kommunikation erfolgt zunächst anonym über PARTNERKONTOR.";
    const inquiryForm = document.createElement("form");
    inquiryForm.className = "product-inquiry-form";
    const subjectLabel = document.createElement("label");
    subjectLabel.textContent = "Betreff *";
    const subjectInput = document.createElement("input");
    subjectInput.required = true;
    subjectInput.maxLength = 160;
    subjectInput.value = "Produktanfrage: " + (product.title || "Produkt");
    const descriptionLabel = document.createElement("label");
    descriptionLabel.textContent = "Deine Nachricht *";
    const descriptionInput = document.createElement("textarea");
    descriptionInput.required = true;
    descriptionInput.maxLength = 5000;
    descriptionInput.placeholder = "Was möchtest du zu diesem Produkt wissen?";
    const consentLabel = document.createElement("label");
    consentLabel.className = "checkbox-line";
    const consentInput = document.createElement("input");
    consentInput.type = "checkbox";
    consentInput.required = true;
    const consentText = document.createElement("span");
    consentText.textContent = "Ich bin einverstanden, dass meine Anfrage über PARTNERKONTOR an den Anbieter dieses Produkts weitergeleitet wird. *";
    consentLabel.append(consentInput, consentText);
    const feedback = document.createElement("p");
    feedback.setAttribute("aria-live", "polite");
    const sendButton = document.createElement("button");
    sendButton.type = "submit";
    sendButton.textContent = "Produktanfrage senden";
    inquiryForm.append(subjectLabel, subjectInput, descriptionLabel, descriptionInput, consentLabel, feedback, sendButton);
    inquiryForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!currentCustomer || !currentUser) {
        feedback.className = "error-message";
        feedback.textContent = "Dein Kundenkonto ist noch nicht vollständig geladen.";
        return;
      }
      if (!product.partner_id || !product.business_area_id) {
        feedback.className = "error-message";
        feedback.textContent = "Die Produktzuordnung ist unvollständig. Bitte informiere die Administration.";
        return;
      }
      if (!consentInput.checked || !subjectInput.value.trim() || !descriptionInput.value.trim()) {
        feedback.className = "error-message";
        feedback.textContent = "Bitte fülle die Pflichtfelder aus und bestätige die Weiterleitung.";
        return;
      }
      sendButton.disabled = true;
      feedback.className = "";
      feedback.textContent = "Produktanfrage wird gesendet ...";
      const inquiry = {
        customer_id: currentCustomer.id,
        customer_name: [currentCustomer.first_name, currentCustomer.last_name].filter(Boolean).join(" "),
        email: currentCustomer.email || currentUser.email || "",
        phone: currentCustomer.phone || null,
        postal_code: currentCustomer.postal_code || null,
        subject: subjectInput.value.trim(),
        description: descriptionInput.value.trim(),
        product_id: product.id,
        partner_id: product.partner_id,
        business_area_id: product.business_area_id,
        contact_release_consent: true
      };
      const { error } = await supabaseClient.from("inquiries").insert(inquiry);
      sendButton.disabled = false;
      if (error) {
        console.error("Produktanfrage konnte nicht gespeichert werden:", error);
        feedback.className = "error-message";
        feedback.textContent = "Die Produktanfrage konnte nicht gespeichert werden: " + error.message;
        return;
      }
      feedback.className = "success-message";
      feedback.textContent = "Deine Produktanfrage wurde an den Anbieter übermittelt. Die weitere Kommunikation erfolgt zunächst anonym über PARTNERKONTOR.";
      inquiryForm.reset();
      subjectInput.value = "Produktanfrage: " + (product.title || "Produkt");
      await loadRequests();
    });
    inquiryBox.append(inquiryHeading, inquiryHint, inquiryForm);
    content.appendChild(inquiryBox);
    panel.hidden = false;
    panel.scrollIntoView({behavior:"smooth", block:"nearest"});
  }

  function renderPublishedProducts() {
    const list = document.getElementById("productCatalogList");
    const message = document.getElementById("productCatalogMessage");
    const search = (document.getElementById("productSearch").value || "").trim().toLocaleLowerCase("de-DE");
    const category = document.getElementById("productCategoryFilter").value;
    list.replaceChildren();

    const filtered = publishedProductsCache.filter(product => {
      const haystack = [product.title, product.description, product.category].join(" ").toLocaleLowerCase("de-DE");
      return (!search || haystack.includes(search)) && (!category || product.category === category);
    });

    if (!filtered.length) {
      message.textContent = publishedProductsCache.length
        ? "Keine Produkte passen zu deiner Suche oder Kategorie."
        : "Aktuell sind noch keine Produkte veröffentlicht.";
      return;
    }

    message.textContent = filtered.length + (filtered.length === 1 ? " veröffentlichtes Produkt" : " veröffentlichte Produkte");
    filtered.forEach(product => {
      const card = document.createElement("article");
      card.className = "product-catalog-card";
      const images = (product.partner_product_images || []).slice().sort((a,b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
      if (images.length) {
        const { data } = supabaseClient.storage.from("partner-product-images").getPublicUrl(images[0].storage_path);
        if (data?.publicUrl) {
          const img = document.createElement("img");
          img.className = "product-catalog-image";
          img.src = data.publicUrl;
          img.alt = images[0].alt_text || product.title || "Produktbild";
          img.loading = "lazy";
          card.appendChild(img);
        }
      }
      const title = document.createElement("h3");
      title.textContent = product.title || "Produkt";
      const meta = document.createElement("p");
      meta.className = "product-catalog-meta";
      meta.textContent = "Geschäftsbereich: " + (product.category || "Nicht angegeben");
      const price = document.createElement("p");
      price.className = "product-catalog-price";
      if (product.price_type === "fixed" && product.price != null) {
        price.textContent = Number(product.price).toLocaleString("de-DE", {style:"currency",currency:product.currency || "EUR"});
      } else {
        price.textContent = product.price_type === "negotiable" ? "Preis: Verhandlungsbasis" : "Preis: auf Anfrage";
      }
      const availability = document.createElement("p");
      availability.className = "product-catalog-meta";
      const availabilityLabels = {available:"Verfügbar",on_request:"Auf Anfrage",unavailable:"Derzeit nicht verfügbar"};
      availability.textContent = "Verfügbarkeit: " + (availabilityLabels[product.availability_status] || product.availability_status || "Nicht angegeben");
      const description = document.createElement("p");
      description.className = "product-catalog-description";
      description.textContent = product.description || "Keine Beschreibung vorhanden.";
      const access = document.createElement("p");
      access.className = "product-catalog-meta";
      access.textContent = "Freischaltung: " + customerProductAccessLabel(product.id);
      card.append(title, meta, price, availability, description, access);
      const detailButton = document.createElement("button");
      detailButton.type = "button";
      detailButton.className = "product-detail-button";
      detailButton.textContent = "Produkt ansehen";
      detailButton.addEventListener("click", () => showProductDetails(product.id));
      card.appendChild(detailButton);
      if (images.length > 1) {
        const imageNote = document.createElement("p");
        imageNote.className = "product-catalog-meta";
        imageNote.textContent = images.length + " Produktbilder hinterlegt";
        card.appendChild(imageNote);
      }
      list.appendChild(card);
    });
  }

  async function loadPublishedProducts() {
    const message = document.getElementById("productCatalogMessage");
    const list = document.getElementById("productCatalogList");
    message.textContent = "Veröffentlichte Produkte werden geladen ...";
    list.replaceChildren();
    const { data, error } = await supabaseClient
      .from("partner_products")
      .select("id, partner_id, business_area_id, title, description, category, price_type, price, currency, availability_status, status, created_at, partner_product_images(id, storage_path, alt_text, sort_order)")
      .eq("status", "published")
      .order("created_at", {ascending:false});
    if (error) {
      console.error("Produktkatalog konnte nicht geladen werden:", error);
      message.className = "error-message";
      message.textContent = "Produkte konnten nicht geladen werden: " + error.message;
      publishedProductsCache = [];
      return;
    }
    publishedProductsCache = data || [];
    publishedPartnerNames = {};
    const partnerIds = [...new Set(publishedProductsCache.map(product => product.partner_id).filter(Boolean))];
    if (partnerIds.length) {
      // Öffentliche RPC liefert ausschließlich Firmenbezeichnungen freigegebener
      // Partner zu veröffentlichten Produkten; keine Kontaktdaten werden abgefragt.
      const { data: partners, error: partnerError } = await supabaseClient
        .rpc("get_published_product_partner_names", { p_partner_ids: partnerIds });
      if (partnerError) {
        console.warn("Öffentliche Anbieternamen konnten nicht geladen werden:", partnerError);
      } else {
        (partners || []).forEach(partner => {
          if (partner.company_name && partner.product_partner_id) {
            publishedPartnerNames[partner.product_partner_id] = partner.company_name;
          }
        });
      }
    }
    const categories = [...new Set(publishedProductsCache.map(p => p.category).filter(Boolean))].sort((a,b) => a.localeCompare(b,"de"));
    const filter = document.getElementById("productCategoryFilter");
    const selected = filter.value;
    filter.replaceChildren(new Option("Alle Geschäftsbereiche", ""));
    categories.forEach(name => filter.add(new Option(name, name)));
    filter.value = categories.includes(selected) ? selected : "";
    message.className = "muted";
    renderPublishedProducts();
  }

  document.getElementById("productSearch").addEventListener("input", renderPublishedProducts);
  document.getElementById("productCategoryFilter").addEventListener("change", renderPublishedProducts);
  document.getElementById("reloadProductCatalogButton").addEventListener("click", loadPublishedProducts);
  document.getElementById("closeProductDetailButton").addEventListener("click", () => {
    document.getElementById("productDetailPanel").hidden = true;
  });

  // Geschäftsbereiche für die allgemeine Vermittlungsanfrage laden.
  async function loadGeneralRequestBusinessAreas() {
    const select = document.getElementById("generalRequestBusinessArea");
    select.replaceChildren(new Option("Geschäftsbereiche werden geladen ...", ""));
    select.disabled = true;
    const { data, error } = await supabaseClient
      .from("business_areas")
      .select("id, name")
      .order("name", { ascending: true });
    select.replaceChildren(new Option("Bitte Geschäftsbereich auswählen", ""));
    if (error) {
      console.error("Geschäftsbereiche konnten nicht geladen werden:", error);
      select.add(new Option("Geschäftsbereiche konnten nicht geladen werden", ""));
      document.getElementById("generalRequestMessage").textContent = "Geschäftsbereiche konnten nicht geladen werden: " + error.message;
      return;
    }
    (data || []).forEach(area => select.add(new Option(area.name, area.id)));
    select.disabled = false;
    if (!data || !data.length) {
      select.add(new Option("Derzeit keine Geschäftsbereiche verfügbar", ""));
      select.disabled = true;
    }
  }

  // Allgemeine Vermittlungsanfrage: Die Partnerzuordnung übernimmt der Datenbank-Trigger.
  document.getElementById("generalRequestForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = document.getElementById("submitGeneralRequestButton");
    const message = document.getElementById("generalRequestMessage");
    const businessAreaId = document.getElementById("generalRequestBusinessArea").value;
    const subject = document.getElementById("generalRequestSubject").value.trim();
    const description = document.getElementById("generalRequestDescription").value.trim();
    if (!currentCustomer || !currentUser) {
      message.className = "error-message";
      message.textContent = "Dein Kundenkonto ist noch nicht vollständig geladen.";
      return;
    }
    if (!businessAreaId || !subject || !description || !document.getElementById("generalRequestConsent").checked) {
      message.className = "error-message";
      message.textContent = "Bitte wähle einen Geschäftsbereich, fülle die Pflichtfelder aus und bestätige die Weiterleitung.";
      return;
    }
    button.disabled = true;
    button.textContent = "Anfrage wird übermittelt ...";
    message.className = "";
    message.textContent = "";
    const inquiry = {
      customer_id: currentCustomer.id,
      customer_name: [currentCustomer.first_name, currentCustomer.last_name].filter(Boolean).join(" "),
      email: currentCustomer.email || currentUser.email || "",
      phone: currentCustomer.phone || null,
      postal_code: currentCustomer.postal_code || null,
      subject,
      description,
      business_area_id: businessAreaId,
      contact_release_consent: true
    };
    const { error } = await supabaseClient.from("inquiries").insert(inquiry);
    button.disabled = false;
    button.textContent = "Vermittlungsanfrage absenden";
    if (error) {
      console.error("Allgemeine Vermittlungsanfrage konnte nicht gespeichert werden:", error);
      message.className = "error-message";
      message.textContent = "Die Anfrage konnte nicht gespeichert werden: " + error.message;
      return;
    }
    message.className = "success-message";
    message.textContent = "Deine Vermittlungsanfrage wurde gespeichert und an passende Partner weitergeleitet. Sie ist noch kein verbindlicher Auftrag.";
    document.getElementById("generalRequestForm").reset();
    await loadRequests();
  });

  // Nur administrativ freigegebene Partnerangebote anzeigen.
  let approvedOffersCache = [];
  let customerPlans = [];
  let walletSimulationReference = null;

  async function loadApprovedOffers() {
    const list = document.getElementById("approvedOffersList");
    const message = document.getElementById("approvedOffersMessage");
    const select = document.getElementById("requestOffer");

    if (!currentUser) return;

    const offerSelector = document.getElementById("approvedOfferSelector");
    const offerDetails = document.getElementById("approvedOfferDetails");
    offerSelector.replaceChildren(new Option("Angebote werden geladen ...", ""));
    offerSelector.disabled = true;
    offerDetails.replaceChildren();
    offerDetails.hidden = true;
    message.textContent = "Freigegebene Angebote werden geladen ...";

    const { data: offers, error } = await supabaseClient
      .from("user_offers")
      .select("id, user_id, offer_title, description, created_at, business_area_id, business_areas(name), pricing_type, fixed_price")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Freigegebene Partnerangebote konnten nicht geladen werden:", error);
      message.className = "error-message";
      message.textContent = "Die Angebote konnten nicht geladen werden: " + error.message;
      return;
    }

    approvedOffersCache = offers || [];
    const userIds = [...new Set(approvedOffersCache.map(offer => offer.user_id).filter(Boolean))];
    let partnerByUser = {};

    if (userIds.length) {
      // Die RPC liefert nur Partnerdaten zu tatsächlich freigegebenen Angeboten.
      // So muss die Tabelle partners nicht allgemein für Kunden lesbar sein.
      const { data: partners, error: partnerError } = await supabaseClient
        .rpc("get_approved_offer_partners", { p_partner_user_ids: userIds });

      if (partnerError) {
        console.error("Partnerzuordnung konnte nicht geladen werden:", partnerError);
        message.textContent = "Die Partnerzuordnung konnte nicht geladen werden. Bitte später erneut versuchen.";
      } else {
        (partners || []).forEach(partner => {
          partnerByUser[partner.partner_user_id] = {
            id: partner.partner_id,
            auth_user_id: partner.partner_user_id,
            partner_number: partner.partner_number,
            company_name: partner.company_name
          };
        });
      }
    }

    // Partner-ID direkt am Angebotsdatensatz hinterlegen, damit jede Anfrage
    // neben der Auth-Benutzer-ID auch die interne partners.id erhält.
    approvedOffersCache.forEach(offer => {
      offer.partner_id = partnerByUser[offer.user_id]?.id || null;
    });

    select.replaceChildren(new Option("Bitte Angebot auswählen", ""));
    approvedOffersCache.forEach(offer => {
      const partner = partnerByUser[offer.user_id];
      const partnerName = partner?.company_name || partner?.partner_number || "Partner";
      const areaName = offer.business_areas?.name || "Geschäftsbereich";
      const priceType = offer.pricing_type || "on_request";
      const priceLabel = priceType === "fixed" && offer.fixed_price != null
        ? Number(offer.fixed_price).toLocaleString("de-DE", {style:"currency",currency:"EUR"})
        : priceType === "negotiable" ? "Preis verhandelbar" : "Preis auf Anfrage";
      const option = new Option(offer.offer_title + " · " + partnerName + " · " + areaName, offer.id);
      select.add(option);
    });

    offerSelector.replaceChildren(new Option("Bitte Partnerangebot auswählen", ""));
    offerDetails.replaceChildren();
    offerDetails.hidden = true;

    if (!approvedOffersCache.length) {
      offerSelector.disabled = true;
      message.textContent = "Aktuell gibt es noch keine freigegebenen Partnerangebote.";
      return;
    }
    offerSelector.disabled = false;

    approvedOffersCache.forEach(offer => {
      const partner = partnerByUser[offer.user_id];
      const partnerName = partner?.company_name || partner?.partner_number || "Partner";
      const areaName = offer.business_areas?.name || "Geschäftsbereich";
      offerSelector.add(new Option(
        (offer.offer_title || "Partnerangebot") + " · " + partnerName + " · " + areaName,
        offer.id
      ));
    });

    function showSelectedOffer() {
      const offer = approvedOffersCache.find(item => item.id === offerSelector.value);
      offerDetails.replaceChildren();
      offerDetails.hidden = !offer;
      if (!offer) return;

      const partner = partnerByUser[offer.user_id];
      const meta = document.createElement("div");
      meta.className = "request-meta";
      meta.textContent = [
        partner?.company_name || partner?.partner_number || "Partner",
        offer.business_areas?.name || "Geschäftsbereich"
      ].join(" · ");

      const price = document.createElement("p");
      price.className = "offer-price";
      const type = offer.pricing_type || "on_request";
      price.textContent = type === "fixed" && offer.fixed_price != null
        ? "Festpreis: " + Number(offer.fixed_price).toLocaleString("de-DE", {style:"currency",currency:"EUR"})
        : type === "negotiable" ? "Preis verhandelbar" : "Preis auf Anfrage";

      const description = document.createElement("div");
      description.className = "request-description";
      description.textContent = offer.description || "Keine weitere Beschreibung vorhanden.";

      const button = document.createElement("button");
      button.type = "button";
      button.className = "offer-select-button";
      button.textContent = "Dieses Angebot anfragen";
      button.addEventListener("click", () => {
        select.value = offer.id;
        updateSelectedOfferInfo();
        showCustomerSection("newRequestCard", true);
      });
      offerDetails.append(meta, price, description, button);
    }
    offerSelector.onchange = showSelectedOffer;
    message.textContent = approvedOffersCache.length + " freigegebene(s) Angebot/Angebote gefunden.";
  }

  function updateSelectedOfferInfo() {
    const offer = approvedOffersCache.find(item => item.id === document.getElementById("requestOffer").value);
    const info = document.getElementById("selectedOfferInfo");
    const priceField = document.getElementById("priceProposalField");
    const priceInput = document.getElementById("requestPriceProposal");
    if (!offer) {
      info.textContent = "Wähle ein Angebot aus der Liste oben oder hier im Formular.";
      priceField.hidden = true;
      priceInput.required = false;
      return;
    }
    const type = offer.pricing_type || "on_request";
    if (type === "fixed") {
      info.textContent = "Der Partner hat einen Festpreis hinterlegt: " +
        (offer.fixed_price == null ? "Preisangabe fehlt" : Number(offer.fixed_price).toLocaleString("de-DE", {style:"currency",currency:"EUR"}));
      priceField.hidden = true;
      priceInput.required = false;
    } else if (type === "negotiable") {
      info.textContent = "Der Preis ist verhandelbar. Du kannst einen unverbindlichen Preisvorschlag eintragen.";
      priceField.hidden = false;
      priceInput.required = false;
    } else {
      info.textContent = "Der Preis wird auf Anfrage mitgeteilt.";
      priceField.hidden = true;
      priceInput.required = false;
    }
  }

  document.getElementById("requestOffer").addEventListener("change", updateSelectedOfferInfo);

  // Eigenes Wallet und die eigenen Buchungen laden.
  function euroAusCentTarif(value) {
    return (Number(value || 0) / 100).toLocaleString("de-DE", {style:"currency", currency:"EUR"});
  }

async function loadCustomerPlans() {
    const card = document.getElementById("subscriptionCard");
    const select = document.getElementById("customerPlanSelect");
    const details = document.getElementById("customerPlanDetails");
    const message = document.getElementById("customerPlanMessage");
    const current = document.getElementById("currentSubscription");
    card.hidden = false;
    message.textContent = "";
    select.replaceChildren(new Option("Tarife werden geladen ...", ""));

    const [plansResult, subscriptionResult] = await Promise.all([
      supabaseClient.from("subscription_plans")
        .select("id,code,name,account_type,plan_tier,duration_months,price_cents,is_trial,active")
        .eq("account_type", "customer").eq("active", true).eq("is_trial", false)
        .order("price_cents", {ascending:true}),
      supabaseClient.from("user_subscriptions")
        .select("id,plan_id,status,starts_at,expires_at,auto_renew")
        .eq("user_id", currentUser.id)
        .in("status", ["active","trial"])
        .limit(1).maybeSingle()
    ]);

    if (plansResult.error) {
      select.replaceChildren(new Option("Tarife konnten nicht geladen werden", ""));
      details.textContent = "Fehler beim Laden der Kundentarife: " + plansResult.error.message;
      message.className = "error-message";
      message.textContent = "Tarife konnten nicht geladen werden.";
      return;
    }
    customerPlans = plansResult.data || [];
    select.replaceChildren();
    if (!customerPlans.length) {
      select.add(new Option("Keine aktiven Kundentarife vorhanden", ""));
      details.textContent = "In der Tarifverwaltung ist derzeit kein aktiver Kundentarif hinterlegt.";
      document.getElementById("purchaseCustomerPlanButton").disabled = true;
    } else {
      customerPlans.forEach(plan => {
        select.add(new Option(
          `${plan.name} · ${Number(plan.duration_months || 0)} Monat(e) · ${euroAusCentTarif(plan.price_cents)}`,
          plan.id
        ));
      });
      document.getElementById("purchaseCustomerPlanButton").disabled = false;
      showCustomerPlanDetails();
    }

    if (subscriptionResult.error) {
      current.textContent = "Aktueller Tarif konnte nicht geladen werden.";
    } else if (subscriptionResult.data) {
      const active = subscriptionResult.data;
      const plan = customerPlans.find(p => p.id === active.plan_id);
      const expiry = active.expires_at ? new Date(active.expires_at).toLocaleDateString("de-DE") : "ohne Enddatum";
      current.textContent = "Aktueller Tarif: " + (plan?.name || "Tarif") + " · Status: " + active.status + " · gültig bis: " + expiry;
    } else {
      current.textContent = "Aktuell ist kein aktives Kundenabonnement hinterlegt.";
    }
  }

function showCustomerPlanDetails() {
    const plan = customerPlans.find(p => p.id === document.getElementById("customerPlanSelect").value);
    const details = document.getElementById("customerPlanDetails");
    if (!plan) {
      details.textContent = "Bitte wähle einen Tarif.";
      return;
    }
    details.textContent = `${plan.name} · ${Number(plan.duration_months || 0)} Monat(e) · ${euroAusCentTarif(plan.price_cents)}${plan.is_trial ? " · Testtarif" : ""}`;
  }

async function purchaseCustomerPlan() {
    const button = document.getElementById("purchaseCustomerPlanButton");
    const message = document.getElementById("customerPlanMessage");
    const planId = document.getElementById("customerPlanSelect").value;
    const plan = customerPlans.find(p => p.id === planId);
    if (!currentUser || !plan) {
      message.className = "error-message";
      message.textContent = "Bitte wähle einen verfügbaren Kundentarif.";
      return;
    }
    const price = euroAusCentTarif(plan.price_cents);
    if (!confirm(`Möchtest du den Tarif „${plan.name}“ für ${price} aus deinem Wallet kaufen?`)) return;

    button.disabled = true;
    message.className = "";
    message.textContent = "Tarifkauf wird über Supabase verarbeitet ...";
    const reference = "sub_customer_" + (window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now() + "_" + Math.random().toString(36).slice(2));
    try {
      const {data, error} = await supabaseClient.rpc("purchase_subscription_with_wallet", {
        p_plan_id: plan.id,
        p_reference: reference
      });
      if (error) throw error;
      if (!data || data.success !== true) {
        throw new Error(data?.message || data?.error || "Der Tarifkauf wurde vom Server nicht bestätigt.");
      }
      message.className = "success-message";
      message.textContent = "Tarif erfolgreich gebucht. " + (data.message || "");
      await loadWallet();
      await loadCustomerPlans();
    } catch (error) {
      message.className = "error-message";
      message.textContent = "Tarifkauf fehlgeschlagen: " + (error.message || "Unbekannter Fehler");
    } finally {
      button.disabled = false;
    }
  }

function neueWalletReferenz() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return "sim_" + window.crypto.randomUUID();
    return "sim_" + Date.now() + "_" + Math.random().toString(36).slice(2, 12);
  }

function euroAusCent(value) {
    return (Number(value || 0) / 100).toLocaleString("de-DE", {style:"currency", currency:"EUR"});
  }

function checkoutMeldung(text, type="") {
    const el = document.getElementById("walletCheckoutStatus");
    el.textContent = text;
    el.className = type;
  }

  async function loadWallet() {
    const card = document.getElementById("walletCard");
    const balanceElement = document.getElementById("walletBalance");
    const transactionsElement = document.getElementById("walletTransactions");
    const message = document.getElementById("walletMessage");
    if (!currentUser) return;
    // Der Bereich bleibt verborgen, bis der Kunde "Mein Guthaben" auswählt.
    balanceElement.textContent = "Guthaben wird geladen ...";
    const transactionSelector = document.getElementById("walletTransactionSelector");
    const transactionDetails = document.getElementById("walletTransactionDetails");
    transactionSelector.replaceChildren(new Option("Bitte Buchung auswählen", ""));
    transactionSelector.disabled = true;
    transactionDetails.replaceChildren();
    transactionDetails.hidden = true;
    message.textContent = "";

    const { data: wallet, error: walletError } = await supabaseClient
      .from("user_wallets").select("balance_cents, currency")
      .eq("user_id", currentUser.id).maybeSingle();
    if (walletError) {
      console.error("Wallet konnte nicht geladen werden:", walletError);
      balanceElement.textContent = "Guthaben nicht verfügbar";
      message.className = "error-message";
      message.textContent = "Das Guthaben konnte nicht geladen werden. Bitte prüfe die Wallet-Leseberechtigung.";
      return;
    }
    const currency = wallet?.currency || "EUR";
    balanceElement.textContent = (Number(wallet?.balance_cents || 0) / 100).toLocaleString("de-DE", { style: "currency", currency });

    const { data: transactions, error: transactionsError } = await supabaseClient
      .from("wallet_transactions")
      .select("id, transaction_type, amount_cents, status, source, description, created_at")
      .eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(30);
    if (transactionsError) {
      console.error("Wallet-Buchungen konnten nicht geladen werden:", transactionsError);
      message.className = "error-message";
      message.textContent = "Die Buchungshistorie konnte nicht geladen werden.";
      return;
    }
    transactionSelector.replaceChildren(new Option("Bitte Buchung auswählen", ""));
    transactionDetails.replaceChildren();
    transactionDetails.hidden = true;

    if (!transactions || transactions.length === 0) {
      transactionSelector.disabled = true;
      message.textContent = "Bisher liegen keine Wallet-Buchungen vor.";
      return;
    }
    transactionSelector.disabled = false;

    transactions.forEach((transaction, index) => {
      const title = transaction.description || transaction.transaction_type || "Wallet-Buchung";
      const amount = (Number(transaction.amount_cents || 0) / 100).toLocaleString("de-DE", { style: "currency", currency });
      transactionSelector.add(new Option(title + " · " + amount, String(index)));
    });

    transactionSelector.onchange = () => {
      const transaction = transactions[Number(transactionSelector.value)];
      transactionDetails.replaceChildren();
      transactionDetails.hidden = !transaction;
      if (!transaction) return;

      const amount = document.createElement("p");
      amount.className = "wallet-amount";
      amount.textContent = (Number(transaction.amount_cents || 0) / 100).toLocaleString("de-DE", { style: "currency", currency });

      const meta = document.createElement("div");
      meta.className = "wallet-transaction-meta";
      const date = transaction.created_at ? new Date(transaction.created_at).toLocaleString("de-DE") : "Datum nicht verfügbar";
      meta.textContent = date + " · " + (transaction.status || "Status unbekannt") + (transaction.source ? " · " + transaction.source : "");

      const description = document.createElement("p");
      description.textContent = transaction.description || transaction.transaction_type || "Wallet-Buchung";
      transactionDetails.append(description, amount, meta);
    };
  }

  // Eigene Anfragen laden. Die Datenbank-RLS muss den Zugriff
  // zusätzlich auf den angemeldeten Kunden beschränken.
  async function loadRequests() {
    const requestList = document.getElementById("requestList");
    const message = document.getElementById("requestListMessage");

    if (!currentCustomer) return;

    requestList.innerHTML = '<p class="empty-state">Anfragen werden geladen ...</p>';
    message.textContent = "";

    const { data, error } = await supabaseClient
      .from("inquiries")
      .select("id, subject, description, status, created_at, updated_at, partner_id, partner_user_id, business_area_id, business_areas(name)")
      .eq("customer_id", currentCustomer.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Anfragen konnten nicht geladen werden:", error);
      requestList.innerHTML =
        '<p class="error-message">Deine Anfragen konnten nicht geladen werden. Bitte prüfe die Datenbank-Berechtigungen.</p>';
      return;
    }

    if (!data || data.length === 0) {
      requestList.innerHTML =
        '<p class="empty-state">Du hast bisher noch keine Anfragen gestellt.</p>';
      return;
    }

    // Anfragen als eine durchgehende Liste anzeigen, ohne Gruppenkacheln.
    // Die Detailansicht wird weiter unten so gesteuert, dass immer nur
    // eine Anfrage gleichzeitig geöffnet sein kann.
    requestList.replaceChildren();

    // Eine einzige Auswahlzeile statt vieler dauerhaft sichtbarer Anfrage-Kacheln.
    const requestSelector = document.createElement("select");
    requestSelector.id = "customerRequestSelector";
    requestSelector.setAttribute("aria-label", "Anfrage auswählen");
    requestSelector.style.cssText = "width:100%;margin:0 0 12px;padding:12px;border:1px solid #c9dce9;border-radius:8px;background:#fff;color:#17344d;font:inherit";
    const placeholderOption = document.createElement("option");
    placeholderOption.value = "";
    placeholderOption.textContent = "Bitte Anfrage auswählen";
    requestSelector.appendChild(placeholderOption);
    requestList.appendChild(requestSelector);

    const requestDetailsContainer = document.createElement("div");
    requestDetailsContainer.className = "request-details-container";
    requestDetailsContainer.style.cssText = "display:flex;flex-direction:column;gap:10px";
    requestList.appendChild(requestDetailsContainer);

    const initialUnreadRows = await refreshUnreadCircle();
    const unreadByInquiry = {};
    (initialUnreadRows || []).forEach(row => {
      unreadByInquiry[row.inquiry_id] = Number(row.unread_count || 0);
    });


    const { data: customerMatches, error: customerMatchesError } = await supabaseClient.rpc("get_my_customer_inquiry_matches");
    if (customerMatchesError) {
      console.error("Partnerzuordnungen konnten nicht geladen werden:", customerMatchesError);
    }
    const matchesByInquiry = {};
    (customerMatches || []).forEach(match => {
      if (!matchesByInquiry[match.inquiry_id]) matchesByInquiry[match.inquiry_id] = [];
      matchesByInquiry[match.inquiry_id].push(match);
    });
    const requestItems = new Map();

    for (const request of data) {
      const item = document.createElement("details");
      item.className = "entry-details request-item";
      item.dataset.inquiryId = request.id;
      item.open = true;
      item.hidden = true;

      const option = document.createElement("option");
      option.value = request.id;
      const unreadCount = unreadByInquiry[request.id] || 0;
      option.textContent = (request.subject || "Anfrage") +
        (unreadCount > 0 ? " · " + unreadCount + " ungelesen" : "");
      requestSelector.appendChild(option);

      const detailSummary = document.createElement("summary");
      detailSummary.setAttribute("aria-label", "Anfrage öffnen oder schließen");
      const summaryTitle = document.createElement("span");
      summaryTitle.className = "entry-summary-title";
      summaryTitle.textContent = "Anfragedetails und Nachrichten anzeigen";
      const unreadBadge = document.createElement("span");
      unreadBadge.className = "unread-count-circle";
      unreadBadge.textContent = String(unreadCount);
      unreadBadge.hidden = unreadCount === 0;
      detailSummary.append(summaryTitle, unreadBadge);
      const detailBody = document.createElement("div");
      detailBody.className = "entry-detail-body";

      const meta = document.createElement("div");
      meta.className = "request-meta";
      const date = request.created_at
        ? new Date(request.created_at).toLocaleString("de-DE")
        : "Datum nicht verfügbar";
      meta.textContent = "Eingegangen: " + date + " · Status: " + (request.status || "Offen");

      const description = document.createElement("div");
      description.className = "request-description";
      description.textContent = request.description || "";

      detailBody.append(meta, description);

      const offerPanel = document.createElement("section");
      offerPanel.style.cssText = "margin-top:12px;padding:12px;border:1px solid #d5e5ef;border-radius:10px;background:#f5faff";
      const offerHeading = document.createElement("h4");
      offerHeading.textContent = "Preisangebot des Partners";
      offerPanel.appendChild(offerHeading);
      const { data: requestOffers, error: requestOffersError } = await supabaseClient
        .from("inquiry_offers")
        .select("id, offer_version, amount, currency, scope, terms, status")
        .eq("inquiry_id", request.id)
        .order("offer_version", { ascending: false });
      if (requestOffersError) {
        const offerError = document.createElement("p");
        offerError.textContent = "Preisangebot konnte nicht geladen werden: " + requestOffersError.message;
        offerPanel.appendChild(offerError);
      } else {
        const currentOffer = (requestOffers || []).find(row => !["rejected", "withdrawn"].includes(row.status));
        if (currentOffer) {
          const offerSummary = document.createElement("p");
          offerSummary.textContent = "Angebot v" + currentOffer.offer_version + ": " + Number(currentOffer.amount).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + currentOffer.currency;
          const offerScope = document.createElement("p");
          offerScope.style.whiteSpace = "pre-wrap";
          offerScope.textContent = currentOffer.scope || "";
          offerPanel.append(offerSummary, offerScope);
          if (currentOffer.terms) {
            const offerTerms = document.createElement("p");
            offerTerms.style.whiteSpace = "pre-wrap";
            offerTerms.textContent = "Zusätzliche Bedingungen: " + currentOffer.terms;
            offerPanel.appendChild(offerTerms);
          }
        } else {
          const waiting = document.createElement("p");
          waiting.textContent = "Noch liegt kein Preisangebot des Partners vor.";
          offerPanel.appendChild(waiting);
        }
      }
      detailBody.appendChild(offerPanel);

      const requestChatLoaders = [];
      const requestMatches = (matchesByInquiry[request.id] || []).filter(match => match.match_status === "accepted");
      if (requestMatches.length) {
        const chatsHeading = document.createElement("h4");
        chatsHeading.textContent = "Nachrichten mit zugeordneten Partnern";
        detailBody.appendChild(chatsHeading);
      }
      for (const match of requestMatches) {
        const chat = document.createElement("section");
        chat.className = "inquiry-chat";
        chat.style.cssText = "margin-top:12px;padding:12px;border:1px solid #d5e5ef;border-radius:10px;background:#f5faff";
        const partnerName = match.partner_display_name || "Partner";
        const chatTitle = document.createElement("h4");
        chatTitle.textContent = "Chat mit " + partnerName;
        const conversationStatus = document.createElement("span");
        conversationStatus.textContent = "Gespräch aktiv";
        conversationStatus.style.cssText = "display:inline-block;margin:0 0 8px;padding:4px 9px;border-radius:20px;background:#eaf4fb;color:#38566e;font-size:12px;font-weight:600";
        const chatMessages = document.createElement("div");
        chatMessages.className = "inquiry-chat-messages";
        chatMessages.style.cssText = "display:flex;flex-direction:column;gap:8px;margin:10px 0;height:240px;max-height:32vh;overflow-y:auto;overscroll-behavior:contain;padding:9px;border:1px solid #d5e5ef;border-radius:8px;background:#fff";
        chatMessages.textContent = "Nachrichten werden geladen ...";
        const chatForm = document.createElement("form");
        chatForm.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;padding-top:8px;background:#f5faff";
        const chatInput = document.createElement("textarea");
        chatInput.required = true; chatInput.maxLength = 5000; chatInput.rows = 2;
        chatInput.placeholder = "Nachricht schreiben ...";
        chatInput.style.cssText = "flex:1;min-width:180px;padding:10px;border:1px solid #c9dce9;border-radius:8px;background:#fff;color:#17212b";
        const chatSend = document.createElement("button");
        chatSend.type = "submit"; chatSend.textContent = "Senden";
        const chatStatus = document.createElement("p"); chatStatus.setAttribute("aria-live", "polite");
        chatForm.append(chatInput, chatSend);
        chat.append(chatTitle, conversationStatus, chatMessages, chatForm, chatStatus);
        detailBody.appendChild(chat);

        const loadChatMessages = async () => {
          const { data: messages, error: messagesError } = await supabaseClient.rpc("get_inquiry_messages", { p_match_id: match.match_id });
          if (messagesError) { chatMessages.textContent = "Nachrichten konnten nicht geladen werden: " + messagesError.message; return; }
          chatMessages.replaceChildren();
          if (!messages || !messages.length) chatMessages.textContent = "Noch keine Nachrichten vorhanden.";
          (messages || []).forEach(entry => {
            const bubble = document.createElement("div");
            bubble.style.cssText = "padding:8px 10px;border-radius:8px;background:" + (entry.sender_user_id === currentUser.id ? "#e4f1fb" : "#fff") + ";border:1px solid #dce8f0";
            const sender = document.createElement("strong");
            sender.textContent = entry.sender_user_id === currentUser.id ? (currentCustomer?.display_name || "Du") : partnerName;
            const body = document.createElement("div"); body.style.whiteSpace = "pre-wrap"; body.textContent = entry.message;
            const stamp = document.createElement("small"); stamp.textContent = new Date(entry.created_at).toLocaleString("de-DE");
            bubble.append(sender, body, stamp); chatMessages.appendChild(bubble);
          });
          chatMessages.scrollTop = chatMessages.scrollHeight;
          if (item.open) {
            const { error: readError } = await supabaseClient.rpc("mark_inquiry_messages_read", { p_match_id: match.match_id });
            if (readError) {
              console.error("Chatnachrichten konnten nicht als gelesen markiert werden:", readError);
            } else {
              // Zähler unmittelbar nach erfolgreicher Lesemarkierung neu aus der Datenbank laden.
              await refreshUnreadCircle();
            }
          }
        };
        chatForm.addEventListener("submit", async event => {
          event.preventDefault(); const text = chatInput.value.trim(); if (!text || !currentUser) return;
          chatSend.disabled = true; chatStatus.textContent = "Nachricht wird gesendet ...";
          const { error: sendError } = await supabaseClient.rpc("send_inquiry_message", { p_match_id: match.match_id, p_message: text });
          chatSend.disabled = false;
          if (sendError) { chatStatus.textContent = "Senden fehlgeschlagen: " + sendError.message; return; }
          chatInput.value = ""; chatStatus.textContent = "Nachricht gesendet."; await loadChatMessages();
        });
        const refreshChat = document.createElement("button");
        refreshChat.type = "button"; refreshChat.textContent = "Nachrichten aktualisieren";
        refreshChat.addEventListener("click", loadChatMessages);
        chat.appendChild(refreshChat);
        requestChatLoaders.push(loadChatMessages);
        await loadChatMessages();
        window.setInterval(loadChatMessages, 20000);
      }

      item.addEventListener("toggle", async () => {
        if (item.open) {
          requestList.querySelectorAll("details.request-item").forEach(other => {
            if (other !== item) other.open = false;
          });
          await Promise.all(requestChatLoaders.map(load => load()));
        }
      });
      item.append(detailSummary, detailBody);
      requestDetailsContainer.appendChild(item);
      requestItems.set(request.id, item);
    }

    requestSelector.addEventListener("change", async () => {
      const selectedId = requestSelector.value;
      requestItems.forEach((entry, id) => {
        const selected = id === selectedId;
        entry.hidden = !selected;
        entry.open = selected;
      });
      await refreshUnreadCircle();
    });

    requestList.classList.toggle("compact", data.length > 3);
  }

  // Anfrage zu einem konkreten freigegebenen Angebot speichern.
  document.getElementById("requestForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = document.getElementById("submitRequestButton");
    const message = document.getElementById("requestFormMessage");
    const offerId = document.getElementById("requestOffer").value;
    const offer = approvedOffersCache.find(item => item.id === offerId);
    const subject = document.getElementById("requestSubject").value.trim();
    const description = document.getElementById("requestDescription").value.trim();
    const consent = document.getElementById("requestPrivacyConsent").checked;
    const priceValue = document.getElementById("requestPriceProposal").value.trim();

    if (!currentCustomer || !currentUser) {
      message.className = "error-message";
      message.textContent = "Dein Kundenkonto ist noch nicht vollständig geladen.";
      return;
    }
    if (!offer) {
      message.className = "error-message";
      message.textContent = "Bitte wähle ein freigegebenes Partnerangebot aus.";
      return;
    }
    if (!offer.partner_id) {
      message.className = "error-message";
      message.textContent = "Zum ausgewählten Angebot konnte kein aktiver Partnerdatensatz zugeordnet werden. Bitte informiere die Administration.";
      return;
    }
    if (!subject || !description || !consent) {
      message.className = "error-message";
      message.textContent = "Bitte fülle alle Pflichtfelder aus und bestätige die Weiterleitung.";
      return;
    }
    const pricingType = offer.pricing_type || "on_request";
    let priceProposal = null;
    if (pricingType === "negotiable" && priceValue) {
      priceProposal = Number(priceValue.replace(",", "."));
      if (!Number.isFinite(priceProposal) || priceProposal <= 0) {
        message.className = "error-message";
        message.textContent = "Bitte gib einen gültigen Preisvorschlag ein.";
        return;
      }
    }

    submitButton.disabled = true;
    submitButton.textContent = "Anfrage wird gesendet ...";
    message.className = "";
    message.textContent = "";

    const inquiry = {
      customer_id: currentCustomer.id,
      customer_name: [currentCustomer.first_name, currentCustomer.last_name].filter(Boolean).join(" "),
      email: currentCustomer.email || currentUser.email || "",
      phone: currentCustomer.phone || null,
      postal_code: currentCustomer.postal_code || null,
      subject,
      description,
      offer_id: offer.id,
      partner_id: offer.partner_id,
      partner_user_id: offer.user_id,
      business_area_id: offer.business_area_id,
      pricing_type: pricingType,
      price_proposal: priceProposal,
      contact_release_consent: true
    };

    const { error } = await supabaseClient.from("inquiries").insert(inquiry);

    submitButton.disabled = false;
    submitButton.textContent = "Anfrage absenden";

    if (error) {
      console.error("Anfrage konnte nicht gespeichert werden:", error);
      message.className = "error-message";
      message.textContent = "Die Anfrage konnte nicht gespeichert werden: " + error.message +
        ". Falls die neuen Anfragefelder noch nicht in Supabase angelegt wurden, führe zuerst die bereitgestellte SQL-Datei aus.";
      return;
    }

    message.className = "success-message";
    message.textContent = "Deine Anfrage wurde übermittelt. Sie ist noch kein verbindlicher Auftrag. Die Kommunikation erfolgt zunächst anonym über PARTNERKONTOR.";
    document.getElementById("requestForm").reset();
    updateSelectedOfferInfo();
    await loadRequests();
  });

  document.getElementById("businessSuggestionForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = document.getElementById("submitBusinessSuggestionButton");
    const message = document.getElementById("businessSuggestionMessage");
    const proposedName = document.getElementById("suggestionName").value.trim();
    const description = document.getElementById("suggestionDescription").value.trim();

    if (!currentCustomer || !currentUser) {
      message.className = "error-message";
      message.textContent = "Dein Kundenkonto ist noch nicht vollständig geladen.";
      return;
    }
    if (proposedName.length < 2 || !description) {
      message.className = "error-message";
      message.textContent = "Bitte gib einen Namen und eine Beschreibung ein.";
      return;
    }

    button.disabled = true;
    button.textContent = "Vorschlag wird gesendet ...";
    message.className = "";
    message.textContent = "";

    const { error } = await supabaseClient
      .from("business_area_suggestions")
      .insert({
        proposed_name: proposedName,
        description,
        customer_id: currentUser.id,
        status: "pending"
      });

    button.disabled = false;
    button.textContent = "Vorschlag einreichen";

    if (error) {
      console.error("Geschäftsbereich-Vorschlag konnte nicht gespeichert werden:", error);
      message.className = "error-message";
      message.textContent = "Der Vorschlag konnte nicht gespeichert werden: " + error.message;
      return;
    }

    message.className = "success-message";
    message.textContent = "Dein Vorschlag wurde übermittelt und wird von der Administration geprüft.";
    document.getElementById("businessSuggestionForm").reset();
  });

  document.getElementById("reloadApprovedOffersButton").addEventListener("click", loadApprovedOffers);
  document.getElementById("reloadRequestsButton").addEventListener("click", loadRequests);
  document.getElementById("reloadWalletButton").addEventListener("click", loadWallet);

  document.getElementById("customerPlanSelect").addEventListener("change", showCustomerPlanDetails);
  document.getElementById("reloadCustomerPlansButton").addEventListener("click", loadCustomerPlans);
  document.getElementById("purchaseCustomerPlanButton").addEventListener("click", purchaseCustomerPlan);

  document.getElementById("walletTopupButton").addEventListener("click", () => {
    walletSimulationReference = neueWalletReferenz();
    document.getElementById("walletCheckoutReference").textContent = walletSimulationReference;
    checkoutMeldung("");
    document.getElementById("walletCheckoutCard").hidden = false;
    document.getElementById("walletCheckoutCard").scrollIntoView({behavior:"smooth", block:"start"});
  });

  document.getElementById("walletCancelButton").addEventListener("click", () => {
    document.getElementById("walletCheckoutCard").hidden = true;
    walletSimulationReference = null;
    checkoutMeldung("Aufladung geschlossen.");
  });

  document.getElementById("walletPayButton").addEventListener("click", async () => {
    const button = document.getElementById("walletPayButton");
    const amountCents = Number(document.getElementById("walletTopupAmount").value);
    const scenario = document.getElementById("walletPaymentScenario").value;
    if (!currentUser || !walletSimulationReference) {
      checkoutMeldung("Die Sitzung ist nicht vollständig. Bitte lade die Kundenseite neu.", "error-message");
      return;
    }
    if (![1000,2500,5000,10000].includes(amountCents)) {
      checkoutMeldung("Ungültiger Testbetrag.", "error-message");
      return;
    }
    if (scenario === "cancel") {
      checkoutMeldung("Zahlung wurde abgebrochen. Es wurde kein Guthaben gutgeschrieben.");
      walletSimulationReference = null;
      return;
    }
    if (scenario === "declined") {
      checkoutMeldung("Testzahlung abgelehnt. Es wurde kein Guthaben gutgeschrieben.", "error-message");
      walletSimulationReference = null;
      return;
    }
    if (!window.confirm("Testzahlung über " + euroAusCent(amountCents) + " simulieren? Es wird kein echtes Geld bewegt.")) return;
    button.disabled = true;
    checkoutMeldung("Testzahlung wird serverseitig verarbeitet ...");
    try {
      const {data, error} = await supabaseClient.rpc("simulate_customer_wallet_topup", {
        p_amount_cents: amountCents,
        p_reference: walletSimulationReference
      });
      if (error) throw error;
      if (!data || data.success !== true) throw new Error("Die Testzahlung wurde nicht bestätigt.");
      checkoutMeldung("Testzahlung erfolgreich. " + euroAusCent(amountCents) + " wurden gutgeschrieben. Neuer Kontostand: " + euroAusCent(data.balance_cents) + ".", "success-message");
      walletSimulationReference = null;
      await loadWallet();
    } catch (error) {
      checkoutMeldung("Testzahlung nicht gutgeschrieben: " + (error.message || "Unbekannter Fehler"), "error-message");
    } finally {
      button.disabled = false;
    }
  });

    // LOGOUT MIT PROTOKOLLIERUNG

  document.getElementById("logoutButton").addEventListener("click", async () => {
    const logoutButton = document.getElementById("logoutButton");
    const status = document.getElementById("status");

    logoutButton.disabled = true;
    logoutButton.textContent = "Abmeldung läuft ...";
    status.textContent = "";

    try {
      // Die Abmeldung darf nicht davon abhängen, ob die optionale
      // Protokollierung erreichbar ist.
      const { error: clearError } = await supabaseClient.rpc("clear_current_app_session");
      if (clearError) console.error("Sitzung konnte nicht freigegeben werden:", clearError);
      const { error: logoutError } = await supabaseClient.auth.signOut({ scope: "local" });

      if (logoutError) {
        throw logoutError;
      }

      window.location.replace("login.html");
    } catch (error) {
      console.error("Abmeldung fehlgeschlagen:", error);
      status.textContent = "Abmeldung fehlgeschlagen: " + (error.message || "Bitte erneut versuchen.");
      logoutButton.disabled = false;
      logoutButton.textContent = "Erneut abmelden";
    }
  });


  // Löschantrag: speichert nur den Antrag, keine Kontolöschung.
  const delPartnerChoice = document.getElementById("delPartnerChoice");
  const delPartnerReasonWrap = document.getElementById("delPartnerReasonWrap");
  if (delPartnerChoice) delPartnerChoice.addEventListener("change", () => { delPartnerReasonWrap.hidden = !delPartnerChoice.checked; });
  document.getElementById("submitCustomerDeletionRequest")?.addEventListener("click", async () => {
    const msg = document.getElementById("customerDeletionMessage");
    const selected = [];
    if (document.getElementById("delCustomerChoice").checked) selected.push("customer");
    if (delPartnerChoice.checked) selected.push("partner");
    if (!selected.length) { msg.textContent = "Bitte mindestens ein Konto auswählen."; return; }
    if (!document.getElementById("delConfirm").checked) { msg.textContent = "Bitte die ausdrückliche Bestätigung aktivieren."; return; }
    const reasons = {};
    if (selected.includes("customer")) {
      const reason = document.getElementById("delCustomerReason").value;
      if (!reason) { msg.textContent = "Bitte den Löschgrund für das Kundenkonto auswählen."; return; }
      reasons.customer = reason + (document.getElementById("delCustomerReasonText").value.trim() ? ": " + document.getElementById("delCustomerReasonText").value.trim() : "");
    }
    if (selected.includes("partner")) {
      const reason = document.getElementById("delPartnerReason").value;
      if (!reason) { msg.textContent = "Bitte den Löschgrund für das Partnerkonto auswählen."; return; }
      reasons.partner = reason + (document.getElementById("delPartnerReasonText").value.trim() ? ": " + document.getElementById("delPartnerReasonText").value.trim() : "");
    }
    const button = document.getElementById("submitCustomerDeletionRequest"); button.disabled = true; msg.textContent = "Antrag wird gespeichert ...";
    const { data, error } = await supabaseClient.rpc("submit_account_deletion_request", { p_selected_accounts: selected, p_reasons: reasons });
    button.disabled = false;
    msg.textContent = error ? "Antrag konnte nicht gespeichert werden: " + error.message : "Dein Löschantrag wurde gespeichert. Es wurde kein Konto gelöscht. Antragsnummer: " + data;
  });

  loadCustomer();


  // Die Inhaltsbereiche werden ausschließlich über die Button-Leiste im Kundenkonto gesteuert.



