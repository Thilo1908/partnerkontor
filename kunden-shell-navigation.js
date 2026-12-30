(function(){
 if(window.__pkCentralCustomerNavigation)return;
 window.__pkCentralCustomerNavigation=true;
 async function init(){
  const body=document.body;
  if(!body||!body.hasAttribute('data-pk-partner-shell')||body.dataset.pkPartnerShellReady==='1')return;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const sidebar=el('aside','pk-partner-sidebar');sidebar.setAttribute('aria-label','Kundenbereich-Navigation');
  const brand=el('a','pk-partner-sidebrand');brand.href='index.html';brand.append(document.createTextNode('PARTNER'),el('span','','KONTOR'),el('i'));sidebar.append(brand);
  const nav=el('nav','pk-partner-sidenav');nav.setAttribute('aria-label','Hauptnavigation');
  const actionRow=el('div','pk-customer-nav-action-row');
  const logoutOriginal=document.getElementById('logoutButton');
  if(logoutOriginal){
    const logout=el('button','pk-customer-sidebar-logout');
    logout.type='button';logout.textContent='Abmelden';logout.addEventListener('click',()=>logoutOriginal.click());actionRow.append(logout);
  }
  nav.append(actionRow);
  const response=await fetch('kunden-navigation.html',{cache:'no-cache'});
  if(!response.ok)throw new Error('Kunden-Navigation konnte nicht geladen werden.');
  const template=document.createElement('template');template.innerHTML=await response.text();
  const customerLink=template.content.querySelector('[data-role-current="customer"]');
  const currentPath=window.location.pathname.split('/').pop()||'index.html';
  template.content.querySelectorAll('a').forEach(a=>{const icon=a.getAttribute('data-nav-icon');if(icon){const span=el('span','',icon);if(icon==='✉'){span.textContent='✉︎';span.style.color='#000000';span.style.fontFamily='Arial,sans-serif';}a.insertBefore(span,a.firstChild);a.removeAttribute('data-nav-icon');}a.removeAttribute('data-role-current');const target=(a.getAttribute('href')||'').split(/[?#]/)[0];if(target===currentPath||target==='customer.html'){a.setAttribute('aria-current','page');}else{a.removeAttribute('aria-current');}});
  nav.append(template.content);
  let settingsTile=null;
  if(customerLink){
    const current=nav.querySelector('a[href="customer.html"]');
    const original=document.getElementById('settingsToggleButton');
    if(original&&current){
      settingsTile=el('button','pk-customer-sidebar-settings','Einstellungen');
      settingsTile.type='button';
      settingsTile.setAttribute('aria-expanded','false');
      settingsTile.addEventListener('click',()=>{
        const panel=document.getElementById('customerSettingsPanel');
        if(!panel)return;
        const isOpen=!panel.hidden;
        panel.hidden=isOpen;
        const expanded=String(!isOpen);
        original.setAttribute('aria-expanded',expanded);
        original.textContent=isOpen?'Einstellungen':'Einstellungen schließen';
        settingsTile.setAttribute('aria-expanded',expanded);
        settingsTile.classList.toggle('is-active',!isOpen);
        if(!isOpen){
          settingsTile.setAttribute('aria-current','page');
          current.removeAttribute('aria-current');
        }else{
          settingsTile.removeAttribute('aria-current');
          current.setAttribute('aria-current','page');
        }
        const greeting=document.getElementById('customerReturnGreeting');
        if(greeting){
          const anotherSectionOpen=['productCatalogCard','walletCard','approvedOffersCard','generalRequestCard','newRequestCard','businessSuggestionCard','requestsCard']
            .some(id=>{const section=document.getElementById(id);return !!(section&&!section.hidden);});
          greeting.hidden=!isOpen||anotherSectionOpen;
        }
      });
    }
  }
  nav.append(el('div','pk-partner-nav-separator'));
  const sectionNav=document.getElementById('customerSectionNav');
  if(sectionNav){
    sectionNav.classList.add('pk-customer-sidebar-sections');
    if(settingsTile)sectionNav.prepend(settingsTile);
    nav.append(sectionNav);
  }else{
    /* Die sieben Kunden-Unterbereiche aus customer.html bleiben auch auf dieser Inhaltsseite erreichbar. */
    const customerSections=[
      ['▦','Produkte ansehen','productCatalogCard'],
      ['€','Mein Kontostand','walletCard'],
      ['◇','Angebote ansehen','approvedOffersCard'],
      ['?','Hilfe oder Leistung suchen','generalRequestCard'],
      ['✉','Angebot anfragen','newRequestCard'],
      ['＋','Neuen Bereich vorschlagen','businessSuggestionCard'],
      ['▤','Meine Anfragen und Nachrichten','requestsCard']
    ];
    const sectionLinks=el('div','pk-customer-sidebar-sections');
    sectionLinks.setAttribute('aria-label','Kundenbereich');
    if(settingsTile)sectionLinks.append(settingsTile);
    customerSections.forEach(([icon,label,id])=>{
      const link=el('a','pk-customer-sidebar-section-link');
      link.href='customer.html?bereich='+encodeURIComponent(id);
      const iconNode=el('span','',icon);if(icon==='✉'){iconNode.textContent='✉︎';iconNode.style.color='#000000';iconNode.style.fontFamily='Arial,sans-serif';}link.append(iconNode,document.createTextNode(label));
      sectionLinks.append(link);
    });
    nav.append(sectionLinks);
  }
  sidebar.append(nav);
  const top=el('header','pk-partner-top');
  const toggle=el('button','pk-partner-menu-toggle','☰');toggle.type='button';toggle.setAttribute('aria-label','Menü öffnen');toggle.setAttribute('aria-expanded','false');
  const slogan=el('div','pk-partner-top-slogan','Mein Kundenkonto');const accountRow=document.querySelector('.customer-account-details.account-data-row');if(accountRow){accountRow.classList.add('pk-customer-top-account-row');}const spacer=el('div','pk-partner-top-spacer');const quick=el('div','pk-partner-top-actions');
  [['Neue Nachrichten','pkUnreadCircle'],['Abmelden','logoutButton']].forEach(([label,id])=>{const original=document.getElementById(id);if(!original)return;const b=el('button','',label);b.type='button';b.addEventListener('click',()=>original.click());quick.append(b);});
  top.append(toggle,slogan);if(accountRow)top.append(accountRow);top.append(spacer,quick);const overlay=el('div','pk-partner-overlay');
  const close=()=>{body.classList.remove('pk-partner-menu-open');toggle.setAttribute('aria-expanded','false');};
  toggle.addEventListener('click',()=>{const open=body.classList.toggle('pk-partner-menu-open');toggle.setAttribute('aria-expanded',String(open));});overlay.addEventListener('click',close);
  body.prepend(sidebar,top,overlay);body.classList.add('pk-partner-shell-active');body.dataset.pkPartnerShellReady='1';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();