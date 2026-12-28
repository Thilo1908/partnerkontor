(function(){
"use strict";
const URL="https://gzcsqwnkusvbngljqxbd.supabase.co";
const KEY="sb_publishable_XK17n0IGaBcn6xVb0taypg_idMgx67I";
const sections=[["▦","Produkte ansehen","productCatalogCard"],["€","Mein Kontostand","walletCard"],["◇","Angebote ansehen","approvedOffersCard"],["?","Hilfe oder Leistung suchen","generalRequestCard"],["✉","Angebot anfragen","newRequestCard"],["＋","Neuen Bereich vorschlagen","businessSuggestionCard"],["▤","Meine Anfragen und Nachrichten","requestsCard"]];
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function currentPage(){return location.pathname.split("/").pop()||"index.html";}
async function build(customer,user,client){
 const body=document.body;if(body.dataset.pkCustomerView==="1")return;
 const side=node("aside","pk-partner-sidebar");side.setAttribute("aria-label","Kundenbereich-Navigation");
 const brand=node("a","pk-partner-sidebrand");brand.href="index.html";brand.append(document.createTextNode("PARTNER"),node("span","","KONTOR"),node("i"));side.append(brand);
 const nav=node("nav","pk-partner-sidenav");nav.setAttribute("aria-label","Kunden-Navigation");
 const actions=node("div","pk-customer-nav-action-row");
 const logout=node("button","pk-customer-sidebar-logout","Abmelden");logout.type="button";
 logout.addEventListener("click",async()=>{logout.disabled=true;logout.textContent="Abmeldung läuft ...";try{await client.rpc("clear_current_app_session");await client.auth.signOut({scope:"local"});sessionStorage.removeItem("pk-customer-auth");location.replace("login.html");}catch(error){logout.disabled=false;logout.textContent="Abmelden";console.error("Abmeldung fehlgeschlagen:",error);}});
 actions.append(logout);nav.append(actions);
 const response=await fetch("kunden-navigation.html",{cache:"no-cache"});if(!response.ok)throw new Error("Gemeinsame Kundennavigation nicht erreichbar.");
 const template=document.createElement("template");template.innerHTML=await response.text();
 const page=currentPage();
 template.content.querySelectorAll("a[href]").forEach(link=>{
  const href=link.getAttribute("href");
  if(href==="customer.html")return;
  const icon=link.getAttribute("data-nav-icon");if(icon)link.insertBefore(node("span","",icon),link.firstChild);
  link.removeAttribute("data-nav-icon");link.removeAttribute("data-role-current");
  if(href===page)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
 });
 nav.append(template.content);
 const customerLink=node("a","pk-customer-area-link");customerLink.href="customer.html";customerLink.append(node("span","","▣"),document.createTextNode("Mein Kundenbereich"));nav.append(customerLink);
 const settings=node("a","pk-customer-sidebar-settings","Einstellungen");settings.href="customer.html?einstellungen=1";nav.append(settings);
 const separator=node("div","pk-partner-nav-separator");nav.append(separator);
 const functionGroup=node("div","pk-customer-function-links");functionGroup.setAttribute("aria-label","Kundenfunktionen");
 sections.forEach(([icon,label,id])=>{const link=node("a");link.href="customer.html?bereich="+encodeURIComponent(id);link.append(node("span","",icon),document.createTextNode(label));functionGroup.append(link);});
 nav.append(functionGroup);side.append(nav);
 const top=node("header","pk-partner-top");const toggle=node("button","pk-partner-menu-toggle","☰");toggle.type="button";toggle.setAttribute("aria-label","Menü öffnen");toggle.setAttribute("aria-expanded","false");
 const title=node("div","pk-partner-top-slogan","Mein Kundenkonto");const row=node("div","pk-customer-top-account-row");
 const displayName=customer.display_name||[customer.first_name,customer.last_name].filter(Boolean).join(" ")||customer.full_name||customer.name||"Kunde";
 const email=user.email||customer.email||"";const number=customer.customer_number||"";
 const name=node("p","","");name.id="welcome";name.append(node("strong","","Willkommen "),document.createTextNode(displayName));
 const mail=node("p","","");mail.id="welcomeEmail";mail.append(node("strong","","E-Mail: "),document.createTextNode(email));
 const customerNo=node("p","","");customerNo.id="customerNumber";customerNo.append(node("strong","","Kundennummer: "),document.createTextNode(number));
 row.append(name,mail,customerNo);top.append(toggle,title,row);
 const overlay=node("div","pk-partner-overlay");const close=()=>{body.classList.remove("pk-partner-menu-open");toggle.setAttribute("aria-expanded","false");};
 toggle.addEventListener("click",()=>{const open=body.classList.toggle("pk-partner-menu-open");toggle.setAttribute("aria-expanded",String(open));});
 overlay.addEventListener("click",close);
 body.prepend(side,top,overlay);body.classList.add("pk-partner-shell-active");body.dataset.pkCustomerView="1";
 // Der Produktlink wird nur bei mindestens einer aktuell gültigen Freischaltung sichtbar.
 const productLink=nav.querySelector('a[data-pk-product-link]');
 if(productLink){
  const {data:access,error}=await client.from("customer_product_access").select("product_id,status,starts_at,expires_at").eq("customer_id",customer.id);
  if(error)console.error("Produktfreischaltungen konnten nicht geprüft werden:",error);
  const now=Date.now();const active=(access||[]).some(item=>item.status==="active"&&new Date(item.starts_at).getTime()<=now&&(!item.expires_at||new Date(item.expires_at).getTime()>now));
  productLink.hidden=!active;
 }
}
async function start(){
 try{
  if(!window.supabase||!window.supabase.createClient)return;
  const client=window.__pkUnifiedSupabase||window.supabase.createClient(URL,KEY,{auth:{persistSession:true,storage:window.sessionStorage,autoRefreshToken:true,detectSessionInUrl:true}});
  window.__pkUnifiedSupabase=client;
  const {data:{session},error:sessionError}=await client.auth.getSession();if(sessionError||!session)return;
  const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)return;
  const {data:current,error:currentError}=await client.rpc("is_current_app_session");if(currentError||current!==true)return;
  const {data:customer,error}=await client.from("customers").select("id,first_name,last_name,display_name,customer_number,status,email").eq("auth_user_id",user.id).maybeSingle();
  if(error||!customer||customer.status!=="active")return;
  await build(customer,user,client);
 }catch(error){console.error("Gemeinsame Kundennavigation konnte nicht aufgebaut werden:",error);}
}
function load(){if(window.supabase){start();return;}const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.onload=start;script.onerror=()=>console.error("Supabase-Bibliothek konnte nicht geladen werden.");document.head.append(script);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load,{once:true});else load();
})();