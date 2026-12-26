
(function(){
 const URL='https://gzcsqwnkusvbngljqxbd.supabase.co';
 const KEY='sb_publishable_XK17n0IGaBcn6xVb0taypg_idMgx67I';
 const sectionLinks=[['Produkte ansehen','productCatalogCard'],['Mein Kontostand','walletCard'],['Angebote ansehen','approvedOffersCard'],['Hilfe oder Leistung suchen','generalRequestCard'],['Angebot anfragen','newRequestCard'],['Neuen Bereich vorschlagen','businessSuggestionCard'],['Meine Anfragen und Nachrichten','requestsCard']];

 function el(tag,cls,txt){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(txt!==undefined)n.textContent=txt;
  return n;
 }

 function buildShell(){
  if(document.body.dataset.pkUnifiedCustomerShell==='1')return;
  const body=document.body;
  const isStartPage=/\/(?:index\.html)?$/i.test(location.pathname);

  if(isStartPage){
   body.classList.add('pk-partner-start-page');
   const oldHeader=body.querySelector(':scope > header:not(.pk-partner-top)');
   if(oldHeader)oldHeader.remove();
   body.querySelectorAll(':scope > #customerSectionNav, :scope > .pk-partner-section-bar').forEach(n=>n.remove());
  }

  const sidebar=el('aside','pk-partner-sidebar');
  sidebar.setAttribute('aria-label','Kundenbereich-Navigation');

  const brand=el('a','pk-partner-sidebrand');
  brand.href='index.html';
  brand.append(document.createTextNode('PARTNER'),el('span','','KONTOR'),el('i'));
  sidebar.append(brand);

  const nav=el('nav','pk-partner-sidenav');
  nav.setAttribute('aria-label','Hauptnavigation');

  const actions=el('div','pk-customer-nav-action-row');

  const logout=el('button','pk-customer-sidebar-logout','Abmelden');
  logout.type='button';
  logout.addEventListener('click',async()=>{
   logout.disabled=true;
   logout.textContent='Abmeldung läuft ...';
   try{
    const c=window.__pkUnifiedSupabase;
    if(c)await c.auth.signOut();
    sessionStorage.removeItem('pk-customer-auth');
    location.replace('login.html');
   }catch(e){
    logout.disabled=false;
    logout.textContent='Erneut abmelden';
    console.error(e);
   }
  });

  const back=el('a','pk-customer-sidebar-back','Zurück');
  back.href='index.html';
  back.addEventListener('click',e=>{
   if(history.length>1){
    e.preventDefault();
    history.back();
   }
  });
  actions.append(logout,back);
  nav.append(actions);

  const links=[
   ['⌂','Start','index.html'],
   ['▱','Über uns','ueber-uns.html'],
   ['▦','Geschäftsbereiche','geschaeftsbereiche.html'],
   ['✉','Kontakt','kontakt.html'],
   ['▣','Marktplatz','marktplatz.html'],
   ['◇','Produkte','produkte.html'],
   ['▢','Öffentlicher Chat','chat.html'],
   ['♧','Mitglieder-Chat','mitglieder-chat.html'],
   ['▤','Büro & Speicher','buero-speicher.html'],
   ['?','Fragen & Hilfe','fragen-hilfe.html']
  ];

  links.forEach(([icon,label,url])=>{
   const a=el('a');
   a.href=url;
   a.append(el('span','',icon),document.createTextNode(label));
   nav.append(a);
  });

  const customerLink=el('a','pk-customer-area-link');
  customerLink.href='customer.html';
  customerLink.setAttribute('aria-current','page');
  customerLink.append(el('span','','▣'),document.createTextNode('Mein Kundenbereich'));
  nav.append(customerLink);

  const settings=el('button','pk-customer-sidebar-settings','Einstellungen');
  settings.type='button';
  settings.addEventListener('click',()=>{
   location.href='customer.html?einstellungen=1';
  });
  nav.append(settings);

  const separator=el('div','pk-partner-nav-separator');
  nav.append(separator);

  const sub=el('div','pk-customer-sidebar-sections');
  sub.setAttribute('aria-label','Kundenfunktionen');

  sectionLinks.forEach(([label,id])=>{
   const a=el('a','',label);
   a.href='customer.html?bereich='+encodeURIComponent(id);
   sub.append(a);
  });

  nav.append(sub);
  sidebar.append(nav);

  const top=el('header','pk-partner-top');
  const toggle=el('button','pk-partner-menu-toggle','☰');
  toggle.type='button';
  toggle.setAttribute('aria-label','Menü öffnen');
  toggle.setAttribute('aria-expanded','false');

  const title=el('div','pk-partner-top-slogan',isStartPage?'':'Mein Kundenkonto');
  const spacer=el('div','pk-partner-top-spacer');
  top.append(toggle,title,spacer);

  const overlay=el('div','pk-partner-overlay');
  const close=()=>{
   body.classList.remove('pk-partner-menu-open');
   toggle.setAttribute('aria-expanded','false');
  };

  toggle.addEventListener('click',()=>{
   const open=body.classList.toggle('pk-partner-menu-open');
   toggle.setAttribute('aria-expanded',String(open));
  });
  overlay.addEventListener('click',close);

  body.prepend(sidebar,top,overlay);
  body.classList.add('pk-partner-shell-active');
  body.dataset.pkUnifiedCustomerShell='1';
 }

 async function start(){
  if(location.pathname.toLowerCase().endsWith('/customer.html') ||
     location.pathname.toLowerCase()==='customer.html')return;
  if(!window.supabase)return;

  let client;
  try{
   client=window.supabase.createClient(URL,KEY,{
    auth:{
     persistSession:true,
     storage:window.sessionStorage,
     autoRefreshToken:true,
     detectSessionInUrl:true
    }
   });
   window.__pkUnifiedSupabase=client;
  }catch(e){
   console.error('Kunden-Navigation:',e);
   return;
  }

  try{
   const {data:{session}}=await client.auth.getSession();
   if(!session)return;

   const {data:userData}=await client.auth.getUser();
   const user=userData&&userData.user;
   if(!user)return;

   const {data:customer,error}=await client
    .from('customers')
    .select('id,status')
    .eq('auth_user_id',user.id)
    .maybeSingle();

   if(error||!customer||customer.status!=='active')return;
   buildShell();
  }catch(e){
   console.error('Kundenstatus konnte nicht geprüft werden:',e);
  }
 }

 function load(){
  if(window.supabase){
   start();
   return;
  }
  const existing=document.querySelector('script[data-pk-supabase-loader]');
  if(existing){
   existing.addEventListener('load',start,{once:true});
   return;
  }
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.dataset.pkSupabaseLoader='1';
  s.onload=start;
  document.head.append(s);
 }

 if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',load,{once:true});
 }else{
  load();
 }
})();
