/* PARTNERKONTOR – gemeinsamer visueller Website-Arbeitsplatz */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const frame = $("websiteStudioFrame");
  const wrap = $("websiteStudioFrameWrap");
  const headingRow = $("pkElementEditorHeadingRow");
  const toolbar = $("pkElementEditorToolbar");
  const fileEditor = $("pk-github-style-editor");
  if (!frame || !wrap || !headingRow || !toolbar || !fileEditor || $("pkUnifiedStudio")) return;

  const style = document.createElement("style");
  style.textContent = `
    #pkUnifiedStudio{position:relative;z-index:20;margin:10px 0 14px;color:#172b3b;font:14px Arial,sans-serif}
    #pkUnifiedStudio *{box-sizing:border-box}
    #pkUnifiedStudio .pkus-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    #pkUnifiedStudio button,#pkUnifiedStudio input,#pkUnifiedStudio select,#pkUnifiedStudio textarea{font:inherit}
    #pkUnifiedStudio button{border:1px solid #bd984f;border-radius:8px;padding:8px 11px;background:#e7f3fa;color:#183448;font-weight:700;cursor:pointer}
    #pkUnifiedStudio button[aria-expanded=true],#pkUnifiedStudio button.pk-active{background:#183448;color:#fff;box-shadow:0 2px 0 #bd984f}
    #pkUnifiedStudio .pkus-drawer{display:none;position:fixed;top:180px;left:calc(50% - 380px);right:auto;width:min(760px,calc(100vw - 28px));height:min(540px,calc(100vh - 210px));min-width:320px;min-height:240px;max-width:calc(100vw - 16px);max-height:calc(100vh - 110px);overflow:auto;resize:both;background:#f7fbfd;border:2px solid #bd984f;border-radius:12px;box-shadow:0 12px 35px #102b4038;padding:12px}
    #pkUnifiedStudio .pkus-drawer.open{display:flex;flex-direction:column}
    #pkUnifiedStudio .pkus-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 10px}
    #pkUnifiedStudio .pkus-tab[aria-selected="true"]{background:#183448;color:#fff;box-shadow:0 2px 0 #bd984f}
    #pkUnifiedStudio .pkus-tab-panel{display:none;flex:1;min-height:0;overflow:auto}
    #pkUnifiedStudio .pkus-tab-panel.active{display:flex;flex-direction:column}
    #pkUnifiedStudio .pkus-layout{flex:1;min-height:0;overflow:auto}
    #pkUnifiedStudio .pkus-code{flex:1;min-height:0;overflow:hidden}
    #pk-github-style-editor.pkus-file-editor{position:relative!important;inset:auto!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;resize:none!important;box-shadow:none!important;border:0!important;border-radius:8px!important;overflow:hidden!important;z-index:auto!important;display:none}
    #pk-github-style-editor.pkus-file-editor.open{display:flex;flex-direction:column}
    #pk-github-style-editor.pkus-file-editor .ghe-head{display:none}
    #pk-github-style-editor.pkus-file-editor .ghe-work{height:100%;flex:1;min-height:0;grid-template-columns:170px minmax(0,1fr)}
    #pk-github-style-editor.pkus-file-editor .ghe-main{min-height:0}
    #pk-github-style-editor.pkus-file-editor .ghe-code{min-height:0;flex:1}
    #pk-github-style-editor.pkus-file-editor .ghe-code textarea{min-height:0}
    #pk-github-style-editor.pkus-file-editor .CodeMirror{height:100%}\n    #pkUnifiedStudio .pkus-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-1px -1px 10px;padding:7px 8px;background:#d9edf7;border:1px solid #bd984f;border-radius:7px;cursor:move;user-select:none;touch-action:none}\n    #pkUnifiedStudio .pkus-drawer-head strong{color:#183448}\n    #pkUnifiedStudio .pkus-drawer-head button{padding:4px 9px}\n    #pkUnifiedStudio .pkus-head-actions{display:flex;align-items:center;gap:6px}\n    #pkUnifiedStudio .pkus-head-actions button{min-width:34px;font-size:18px}\n    #pkUnifiedStudio .pkus-head-actions button:disabled{opacity:.4;cursor:not-allowed}
    #pkUnifiedStudio .pkus-layout{display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px}
    #pkUnifiedStudio .pkus-cats{display:grid;align-content:start;gap:6px}
    #pkUnifiedStudio .pkus-cats button{text-align:left}
    #pkUnifiedStudio .pkus-content{min-width:0;background:#fff;border:1px solid #d5e2e9;border-radius:9px;padding:12px;min-height:220px}
    #pkUnifiedStudio .pkus-content h4{margin:0 0 10px;color:#183448}
    #pkUnifiedStudio .pkus-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #pkUnifiedStudio label{display:grid;gap:4px;font-size:12px;font-weight:700;color:#365267}
    #pkUnifiedStudio input,#pkUnifiedStudio select,#pkUnifiedStudio textarea{width:100%;min-width:0;padding:8px;border:1px solid #aebfca;border-radius:6px;background:#fff;color:#172b3b}
    #pkUnifiedStudio .pkus-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}
    #pkUnifiedStudio .pkus-note{font-size:12px;color:#526b7c;margin:8px 0}
    #pkUnifiedStudio .pkus-code{display:none;margin-top:12px}
    #pkUnifiedStudio .pkus-code.open{display:block}
    #pk-github-style-editor.pkus-file-editor{display:none;margin:12px 0 0}
    #pk-github-style-editor.pkus-file-editor.open{display:block}
    #pk-github-style-editor.pkus-file-editor .ghe-work{min-height:0;grid-template-columns:170px minmax(0,1fr)}
    #pk-github-style-editor.pkus-file-editor .ghe-code{min-height:260px}
    #pk-github-style-editor.pkus-file-editor .ghe-code textarea{min-height:260px}
    #pk-github-style-editor.pkus-file-editor .ghe-tools{gap:5px;padding:7px}
    #pk-github-style-editor.pkus-file-editor button.ghe-action{padding:6px 8px;font-size:12px}
    @media(max-width:650px){#pkUnifiedStudio .pkus-drawer{left:8px;top:88px;width:calc(100vw - 16px);height:calc(100dvh - 104px);min-width:0;min-height:180px;padding:8px}#pkUnifiedStudio .pkus-layout{grid-template-columns:1fr;gap:7px}#pkUnifiedStudio .pkus-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;max-height:34vh;overflow:auto}#pkUnifiedStudio .pkus-cats button{padding:7px 6px;font-size:12px}#pkUnifiedStudio .pkus-content{min-height:0;padding:9px;overflow:auto}#pkUnifiedStudio .pkus-fields{grid-template-columns:1fr}#pkUnifiedStudio .pkus-tabs{margin-bottom:6px}#pk-github-style-editor.pkus-file-editor .ghe-work{grid-template-columns:1fr}}
  `;
  // Doppelte Schaltflächen bleiben als interne Steuerung vorhanden, werden aber nicht angezeigt.
  style.textContent += "\\n#pkElementEditorToolbar #pkElementSelectButton{display:none!important}\\n#pkus-undo,#pkus-select{display:none!important}";
  document.head.appendChild(style);

  style.textContent += ".pkus-inline-image-editor{margin-top:12px;padding:10px;border:1px solid #c9d7df;border-radius:10px;background:#fff;max-height:58vh;overflow:auto}.pkus-inline-image-editor canvas{max-width:100%;height:auto}.pkus-inline-image-editor button,.pkus-inline-image-editor select,.pkus-inline-image-editor input{max-width:100%;min-height:36px}.pkus-inline-image-editor [role=status]{position:static!important;width:auto!important;}"; 
  const host = wrap.closest(".panel") || wrap.parentElement;
  const ui = document.createElement("section");
  ui.id = "pkUnifiedStudio";
  ui.innerHTML = `
    <div class="pkus-top">
      <button type="button" id="pkus-menu" aria-expanded="false">☰ Bearbeitungsmenü</button><button type="button" id="pkus-undo" disabled>Rückgängig</button>
      <button type="button" id="pkus-select">Element auswählen</button>
      <span id="pkus-selected" class="pkus-note">Noch kein Element ausgewählt</span>
    </div>
    <div class="pkus-drawer" id="pkus-drawer"><div class="pkus-drawer-head" id="pkus-drawer-head"><strong>PARTNERKONTOR – Bearbeitungswerkzeuge</strong><div class="pkus-head-actions"><button type="button" id="pkus-mark-element" aria-pressed="false">Element markieren</button><button type="button" id="pkus-undo-head" title="Letzten Arbeitsschritt rückgängig" aria-label="Rückgängig" disabled>↶</button><button type="button" id="pkus-redo-head" title="Rückgängig gemachten Schritt wiederholen" aria-label="Wiederholen" disabled>↷</button><button type="button" id="pkus-close" aria-label="Fenster schließen">✕</button></div></div>
      <div class="pkus-tabs" role="tablist" aria-label="Bearbeitungsart"><button type="button" class="pkus-tab" id="pkus-tab-visual" role="tab" aria-selected="true">Visuell bearbeiten</button><button type="button" class="pkus-tab" id="pkus-tab-code" role="tab" aria-selected="false">Quelltext</button></div>
      <div class="pkus-tab-panel active" id="pkus-panel-visual" role="tabpanel"><div class="pkus-layout">
        <nav class="pkus-cats" aria-label="Bearbeitungskategorien">
          <button data-cat="elements">Elemente</button>\n          <button data-cat="media">Bilder und Medien</button>\n          <button data-cat="sections">Kopf, Fuß, Navigation und Main</button>
          <button data-cat="text">Schrift und Text</button>
          <button data-cat="position">Position und Größe</button>
          <button data-cat="lines">Linien und Rahmen</button>
          <button data-cat="background">Hintergrund</button>
          <button data-cat="pages">Seitenverwaltung</button>
          <button data-cat="navigation">Navigation</button>
          <button data-cat="responsive">PC / Tablet / Handy</button>
          <button data-cat="code">HTML / CSS / JavaScript</button>
          <button data-cat="save">Speichern und Prüfen</button>
        </nav>
        <div class="pkus-content" id="pkus-content">
          <h4>Bearbeitungswerkzeuge</h4>
          <p>Wähle links eine Kategorie. Änderungen werden zunächst nur in der lokalen Seitenvorschau vorgenommen.</p>
        </div>
      </div>
      </div><div class="pkus-tab-panel pkus-code" id="pkus-code" role="tabpanel"></div>
    </div>`;
  headingRow.insertAdjacentElement("afterend", ui);
  fileEditor.classList.add("pkus-file-editor");
  ui.querySelector("#pkus-code").appendChild(fileEditor);

  const doc = () => { try { return frame.contentDocument; } catch (_) { return null; } };
  // Gemeinsame Auswahl: der bestehende Element-Editor markiert Vorschau UND HTML-Quelltext.
  const selectButton = $("pkElementSelectButton");
  const codeButton = $("pkElementCodeButton");
  const getSelected = () => {
    const d = doc();
    return d?.querySelector('[data-pk-editor-selected="true"]') || null;
  };
  const undoControl=$("pkus-undo");
  const elementUndo=$("pkElementUndoToolbar");
  const redoHead=$("pkus-redo-head"), undoHead=$("pkus-undo-head");
  undoControl.addEventListener("click",()=>elementUndo?.click());
  undoHead.addEventListener("click",()=>elementUndo?.click());
  redoHead.addEventListener("click",()=>document.dispatchEvent(new CustomEvent("pk-studio-redo")));
  document.addEventListener("pk-studio-undo-state",e=>{const canUndo=!!e.detail?.available,canRedo=!!e.detail?.redoAvailable;undoControl.disabled=!canUndo;undoHead.disabled=!canUndo;redoHead.disabled=!canRedo;});
  document.addEventListener("pk-studio-record-undo",()=>{document.dispatchEvent(new CustomEvent("pk-studio-capture-undo"));});
  const recordUndo=()=>document.dispatchEvent(new CustomEvent("pk-studio-record-undo"));
  const status = text => { const s=$("pkElementEditorStatus"); if(s) s.textContent=text; $("pkus-selected").textContent=text; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  $("pkus-mark-element").addEventListener("click",()=>{
    const active=selectButton?.getAttribute("aria-pressed")==="true";
    setSelecting(!active);
  });
  document.addEventListener("click",e=>{
    if(e.target?.id==="pkus-select"||e.target?.id==="pkus-mark-element"){
      const active=selectButton?.getAttribute("aria-pressed")==="true";
      $("pkus-mark-element").setAttribute("aria-pressed",String(active));
      $("pkus-mark-element").textContent=active?"Markierung beenden":"Element markieren";
    }
  });
  function setSelecting(on){
    if(!selectButton){status("Der Element-Markierer ist nicht geladen.");return;}
    const active=selectButton.getAttribute("aria-pressed")==="true";
    if(active!==on)selectButton.click();
    $("pkus-select").classList.toggle("pk-active",on);
    $("pkus-select").textContent=on?"Markierung beenden":"Element auswählen";
  }
  selectButton?.addEventListener("click",()=>{
    const active=selectButton.getAttribute("aria-pressed")==="true";
    $("pkus-select").classList.toggle("pk-active",active);
    $("pkus-select").textContent=active?"Markierung beenden":"Element auswählen";
    if(active)status("Auswahl aktiv: Element in der Vorschau anklicken.");
  });
  frame.addEventListener("load",()=>{setSelecting(false);status("Vorschau geladen. Element auswählen.");});
  $("pkus-menu").addEventListener("click",()=>{
    const drawer=$("pkus-drawer"),open=!drawer.classList.contains("open");
    drawer.classList.toggle("open",open);$("pkus-menu").setAttribute("aria-expanded",String(open));
  });

  const switchTab=which=>{
    const visual=which==="visual";
    $("pkus-panel-visual").classList.toggle("active",visual);
    $("pkus-code").classList.toggle("active",!visual);
    $("pkus-tab-visual").setAttribute("aria-selected",String(visual));
    $("pkus-tab-code").setAttribute("aria-selected",String(!visual));
    fileEditor.classList.toggle("open",!visual);
    if(!visual){$("pkus-drawer").classList.add("open");$("pkus-menu").setAttribute("aria-expanded","true");}
  };
  $("pkus-tab-visual").addEventListener("click",()=>switchTab("visual"));
  $("pkus-tab-code").addEventListener("click",()=>switchTab("code"));

  const drawer=$("pkus-drawer"), dragHandle=$("pkus-drawer-head");
  $("pkus-close").addEventListener("click",()=>{drawer.classList.remove("open");$("pkus-menu").setAttribute("aria-expanded","false");});
  let drag=null;
  dragHandle.addEventListener("pointerdown",e=>{
    if(e.target.closest("button"))return;
    const rect=drawer.getBoundingClientRect();
    drag={x:e.clientX,y:e.clientY,left:rect.left,top:rect.top};
    dragHandle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  dragHandle.addEventListener("pointermove",e=>{
    if(!drag)return;
    const left=Math.max(0,Math.min(window.innerWidth-drawer.offsetWidth,drag.left+e.clientX-drag.x));
    const top=Math.max(0,Math.min(window.innerHeight-90,drag.top+e.clientY-drag.y));
    drawer.style.left=left+"px";drawer.style.top=top+"px";drawer.style.right="auto";
  });
  const stopDrag=()=>{drag=null;};
  dragHandle.addEventListener("pointerup",stopDrag);
  dragHandle.addEventListener("pointercancel",stopDrag);

  const content=$("pkus-content");
  const fields=(title,body,note="Änderungen sind zunächst nur in der lokalen Vorschau aktiv.")=>{
    content.innerHTML="<h4>"+title+"</h4>"+body+'<p class="pkus-note">'+note+"</p>";
  };
  const input=(label,id,value,type="text")=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></label>';
  const select=(label,id,opts,value)=>'<label>'+label+'<select id="'+id+'">'+opts.map(x=>'<option '+(x[0]===value?'selected':'')+' value="'+esc(x[0])+'">'+esc(x[1])+'</option>').join("")+'</select></label>';
  const apply=(fn)=>{const el=getSelected();if(!el){status("Bitte zuerst ein Element in der Vorschau auswählen.");return;}recordUndo();fn(el);status("Änderung in der lokalen Vorschau übernommen. Noch nicht veröffentlicht.");};
  // Live-Vorschau: vor der ersten Änderung genau einen Undo-Snapshot sichern.
  function liveEdit(ids,buttonId,update){
    let pending=false;
    const preview=()=>{const el=getSelected();if(!el)return;if(!pending){recordUndo();pending=true;}update(el);status("Live-Vorschau aktiv. Mit „Übernehmen“ wird der Arbeitsschritt bestätigt.");};
    ids.forEach(id=>{const field=$(id);if(field){field.addEventListener("input",preview);field.addEventListener("change",preview);}});
    const button=$(buttonId);
    if(button)button.onclick=()=>{const el=getSelected();if(!el){status("Bitte zuerst ein Element in der Vorschau auswählen.");return;}if(!pending){recordUndo();update(el);}pending=false;status("Änderung übernommen. Sie bleibt im lokalen Seitenentwurf erhalten; veröffentlicht ist sie noch nicht.");};
  }
  function applySelectedMedia(item){
    const d=doc();if(!d||!item||!item.url)return;
    const target=getSelected();recordUndo();
    if(item.mimeType&&item.mimeType.startsWith("image/")){
      let img=target&&target.tagName==="IMG"?target:null;
      if(!img){img=d.createElement("img");img.style.maxWidth="100%";img.style.height="auto";(target||d.body).append(img);}
      img.src=item.publicUrl||item.url;img.alt=item.alt||item.fileName||"";if(item.mediaId)img.setAttribute("data-pk-media-id",item.mediaId);else img.removeAttribute("data-pk-media-id");
      choose(img);status("Bild mit dauerhafter Medienadresse in die lokale Vorschau übernommen. Bitte Seitenentwurf speichern.");
    }else if(item.mimeType==="application/pdf"){
      const link=d.createElement("a");link.href=item.publicUrl||item.url;link.target="_blank";link.rel="noopener";if(item.mediaId)link.setAttribute("data-pk-media-id",item.mediaId);link.textContent=item.fileName||"Dokument öffnen";(target||d.body).append(link);choose(link);status("PDF mit dauerhafter Medienadresse in die lokale Vorschau übernommen. Vor Veröffentlichung bleibt die Freigabe erforderlich.");
    }else{status("Dieser Medientyp kann hier nicht eingefügt werden.");}
  }
  document.addEventListener("pk-media-selected",event=>applySelectedMedia(event.detail||{}));
  function readQueuedMedia(){
    try{const raw=localStorage.getItem("pk_pending_media_selection");if(!raw)return;const queued=JSON.parse(raw);if(!queued||!queued.url||Date.now()-Number(queued.queuedAt||0)>30*60*1000)return;applySelectedMedia(queued);localStorage.removeItem("pk_pending_media_selection");}
    catch(e){status("Medienübergabe konnte nicht gelesen werden: "+e.message);}
  }
  window.addEventListener("storage",event=>{if(event.key==="pk_pending_media_selection"&&event.newValue){try{applySelectedMedia(JSON.parse(event.newValue));localStorage.removeItem("pk_pending_media_selection");}catch(e){status("Medienübergabe fehlgeschlagen: "+e.message);}}});
  readQueuedMedia();
  let activeCategory="elements";
  document.addEventListener("pk-studio-element-selected",()=>{if(activeCategory)render(activeCategory);});
  function render(cat){
    activeCategory=cat;
    const el=getSelected(), cs=el?getComputedStyle(el):null;
    const v=(prop,fallback="")=>el?(el.style[prop]||cs[prop]||fallback):fallback;
    if(cat==="elements"){
      fields("Elemente",'<div class="pkus-fields">'+select("Elementtyp","new-tag",[["div","Inhaltsbereich"],["h2","Überschrift"],["p","Textabsatz"],["button","Button"],["a","Link"],["img","Bild"],["section","Abschnitt"]],"div")+input("Beschriftung / Text","new-text","Neues Element")+'</div><div class="pkus-actions"><button id="pkus-add">Element einfügen</button><button id="pkus-file-trigger">Element aus Datei einfügen</button><button id="pkus-symbol-trigger">Symbol einfügen</button><button id="pkus-copy">Ausgewähltes Element kopieren</button><button id="pkus-hide">Ein-/Ausblenden</button><button id="pkus-delete">Element aus Vorschau entfernen</button></div><div id="pkus-file-panel" hidden><label>Datei vom Gerät auswählen<input id="pkus-element-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"></label><p class="pkus-note">Bilder werden zunächst nur in die lokale Vorschau eingefügt. SVG-Dateien werden vor dem Einfügen bereinigt.</p></div><div id="pkus-symbol-panel" hidden><div class="pkus-fields">'+input("Symbol suchen","pkus-symbol-search","")+'</div><div id="pkus-symbol-list" class="pkus-actions"></div><div class="pkus-fields">'+input("Symbolgröße (px)","pkus-symbol-size","32","number")+input("Symbolfarbe","pkus-symbol-color","#183448","color")+'</div></div>');
      $("pkus-add").onclick=()=>{const d=doc();if(!d)return;recordUndo();const tag=$("new-tag").value,node=d.createElement(tag);if(tag==="img"){node.alt=$("new-text").value;node.style.maxWidth="100%";}else if(tag==="a"){node.href="#";node.textContent=$("new-text").value;}else{node.textContent=$("new-text").value;} (getSelected()||d.body).append(node);choose(node);status("Element lokal eingefügt.");};
      $("pkus-file-trigger").onclick=()=>{$("pkus-file-panel").hidden=!$("pkus-file-panel").hidden;};
      $("pkus-element-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;const d=doc();if(!d)return;if(!/^image\/(png|jpeg|webp|gif|svg\+xml)$/i.test(file.type)){status("Bitte PNG, JPG, WebP, GIF oder SVG auswählen.");return;}try{let dataUrl;if(file.type==="image/svg+xml"){const parsed=new DOMParser().parseFromString(await file.text(),"image/svg+xml");if(parsed.querySelector("parsererror"))throw new Error("SVG-Datei ist ungültig.");parsed.querySelectorAll("script,foreignObject").forEach(n=>n.remove());parsed.querySelectorAll("*").forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||/javascript:/i.test(a.value))n.removeAttribute(a.name);}));dataUrl="data:image/svg+xml;base64,"+btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(parsed.documentElement))));}else{dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});}recordUndo();const img=d.createElement("img");img.src=dataUrl;img.alt=file.name.replace(/\.[^.]+$/,"");img.style.maxWidth="100%";img.style.height="auto";(getSelected()||d.body).append(img);choose(img);status("Datei in die lokale Vorschau eingefügt. Bitte anschließend lokal speichern.");}catch(err){status("Datei konnte nicht eingefügt werden: "+err.message);}finally{e.target.value="";}});
      const symbols=[{name:"Lupe",paths:["M11 19a8 8 0 1 1 5.657-2.343L22 22","M16.5 16.5 22 22"]},{name:"Brief",paths:["M3 5h18v14H3z","m3 6 9 7 9-7"]},{name:"Benutzer",paths:["M20 21a8 8 0 0 0-16 0","M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8"]},{name:"Einstellungen",paths:["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8","M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.1h-2.6v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.4v-2.6h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V5.4H15v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v2.6h-.1a1.7 1.7 0 0 0-1.5 1z"]},{name:"Haus",paths:["m3 10 9-7 9 7","M5 9v12h14V9","M9 21v-7h6v7"]},{name:"Telefon",paths:["M5 3h14v18H5z","M9 18h6"]},{name:"Warenkorb",paths:["M3 3h2l2.2 11.5h11.6L21 7H6","M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2","M17 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2"]},{name:"Pfeil rechts",paths:["M5 12h14","m12 5 7 7-7 7"]}];
      const symbolList=$("pkus-symbol-list");
      const dummyButton=name=>{const b=doc().createElement("button");b.type="button";b.textContent=name;return b;};
      const drawSymbols=()=>{const q=$("pkus-symbol-search").value.toLowerCase();symbolList.replaceChildren();symbols.filter(x=>x.name.toLowerCase().includes(q)).forEach(x=>{const b=dummyButton(x.name);b.addEventListener("click",()=>{const d=doc();if(!d)return;recordUndo();const svg=d.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width",String(Math.max(8,Number($("pkus-symbol-size").value)||32)));svg.setAttribute("height",String(Math.max(8,Number($("pkus-symbol-size").value)||32)));svg.setAttribute("fill","none");svg.setAttribute("stroke",$("pkus-symbol-color").value);svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("role","img");svg.setAttribute("aria-label",x.name);x.paths.forEach(p=>{const path=d.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d",p);svg.append(path);});(getSelected()||d.body).append(svg);choose(svg);status("Symbol eingefügt. Größe und Farbe können angepasst werden.");});symbolList.append(b);});};
      $("pkus-symbol-trigger").onclick=()=>{$("pkus-symbol-panel").hidden=!$("pkus-symbol-panel").hidden;if(!$("pkus-symbol-panel").hidden)drawSymbols();};
      $("pkus-symbol-search").addEventListener("input",drawSymbols);
      $("pkus-copy").onclick=()=>apply(e=>{const clone=e.cloneNode(true);e.after(clone);choose(clone);});
      $("pkus-hide").onclick=()=>apply(e=>{e.hidden=!e.hidden;});
      $("pkus-delete").onclick=()=>apply(e=>{if(confirm("Element aus der lokalen Vorschau entfernen?")){const p=e.parentElement;e.remove();selected=null;status("Element aus der lokalen Vorschau entfernt.");if(p)choose(p);}});    }else if(cat==="text"){
      fields("Schrift und Text",'<div class="pkus-fields">'+input("Textfarbe","txt-color",v("color","#172b3b"),"color")+input("Schriftgröße (px)","txt-size",parseFloat(v("fontSize","16")))+select("Schriftart","txt-font",[["Arial,sans-serif","Arial"],["Georgia,serif","Georgia"],["Verdana,sans-serif","Verdana"],["Tahoma,sans-serif","Tahoma"],["monospace","Monospace"]],v("fontFamily","Arial,sans-serif"))+select("Schriftstärke","txt-weight",[["400","Normal"],["600","Halbfett"],["700","Fett"],["800","Sehr fett"]],v("fontWeight","400"))+input("Zeilenhöhe","txt-line",v("lineHeight","1.5"))+select("Textausrichtung","txt-align",[["left","Links"],["center","Mittig"],["right","Rechts"],["justify","Blocksatz"]],v("textAlign","left"))+'</div><div class="pkus-actions"><button id="pkus-text-apply">Schrift übernehmen</button></div>');
      liveEdit(["txt-color","txt-size","txt-font","txt-weight","txt-line","txt-align"],"pkus-text-apply",e=>{e.style.color=$("txt-color").value;e.style.fontSize=Math.max(6,Number($("txt-size").value)||16)+"px";e.style.fontFamily=$("txt-font").value;e.style.fontWeight=$("txt-weight").value;e.style.lineHeight=$("txt-line").value;e.style.textAlign=$("txt-align").value;});
    }else if(cat==="position"){
      fields("Position und Größe",'<div class="pkus-fields">'+input("Breite","pos-width",v("width"))+input("Höhe","pos-height",v("height"))+input("Außenabstand","pos-margin",v("margin"))+input("Innenabstand","pos-padding",v("padding"))+select("Darstellung","pos-display",[["block","Block"],["inline-block","Nebeneinander"],["flex","Flex"],["grid","Raster"],["none","Ausblenden"]],v("display","block"))+select("Ausrichtung","pos-align",[["left","Links"],["center","Mittig"],["right","Rechts"]],"left")+'</div><div class="pkus-actions"><button id="pkus-pos-apply">Größe und Position übernehmen</button></div>');
      liveEdit(["pos-width","pos-height","pos-margin","pos-padding","pos-display","pos-align"],"pkus-pos-apply",e=>{["width","height","margin","padding"].forEach(p=>e.style[p]=$("pos-"+p).value);e.style.display=$("pos-display").value;if($("pos-align").value==="center")e.style.marginInline="auto";else if($("pos-align").value==="right")e.style.marginLeft="auto";else e.style.marginInline="";});
    }else if(cat==="lines"){
      fields("Linien und Rahmen",'<div class="pkus-fields">'+input("Rahmenfarbe","bd-color","#bd984f","color")+input("Rahmenstärke (px)","bd-width",parseFloat(v("borderTopWidth","1")))+select("Linienart","bd-style",[["solid","Durchgezogen"],["dashed","Gestrichelt"],["dotted","Gepunktet"],["double","Doppelt"],["none","Keine"]],v("borderStyle","solid"))+input("Eckenradius (px)","bd-radius",parseFloat(v("borderRadius","8")))+input("Schatten","bd-shadow",v("boxShadow","none"))+'</div><div class="pkus-actions"><button id="pkus-bd-apply">Rahmen übernehmen</button></div>');
      liveEdit(["bd-color","bd-width","bd-style","bd-radius","bd-shadow"],"pkus-bd-apply",e=>{e.style.border=$("bd-width").value+"px "+$("bd-style").value+" "+$("bd-color").value;e.style.borderRadius=$("bd-radius").value+"px";e.style.boxShadow=$("bd-shadow").value;});
    }else if(cat==="background"){
      fields("Hintergrund",'<div class="pkus-fields">'+input("Hintergrundfarbe","bg-color",v("backgroundColor","#e6f4fb"),"color")+input("Transparenz (0–1)","bg-alpha","1")+input("Hintergrundbild-URL","bg-image","")+select("Größe","bg-size",[["cover","Ausfüllen"],["contain","Einpassen"],["auto","Originalgröße"]],"cover")+'</div><div class="pkus-actions"><button id="pkus-bg-apply">Hintergrund übernehmen</button></div>');
      liveEdit(["bg-color","bg-alpha","bg-image","bg-size"],"pkus-bg-apply",e=>{e.style.backgroundColor=$("bg-color").value;e.style.opacity=Math.max(0,Math.min(1,Number($("bg-alpha").value)||0));const url=$("bg-image").value.trim();if(url&&/^https:\/\//i.test(url)){e.style.backgroundImage='url("'+url.replace(/["\\]/g,"")+'")';e.style.backgroundSize=$("bg-size").value;}else if(url){status("Für Hintergrundbilder bitte eine https-Adresse verwenden.");}});
    }else if(cat==="pages"){
      const pages=JSON.parse(localStorage.getItem("pk_studio_page_drafts_v1")||"[]");
      fields("Seitenverwaltung",'<div class="pkus-fields">'+input("Dateiname (z. B. neue-seite.html)","page-name","neue-seite.html")+input("Seitentitel","page-title","Neue PARTNERKONTOR-Seite")+'</div><div class="pkus-actions"><button id="pkus-page-new">Seitenentwurf anlegen</button><button id="pkus-page-list">Entwürfe anzeigen</button></div><div id="pkus-page-items"></div>',"Diese Funktion verwaltet lokale Seitenentwürfe. Sie legt noch keine Datei auf GitHub an und löscht keine veröffentlichte Seite.");
      $("pkus-page-new").onclick=()=>{const name=$("page-name").value.trim(),title=$("page-title").value.trim();if(!/^[a-z0-9][a-z0-9-]*\.html$/i.test(name)||name.toLowerCase()==="customer.html"){status("Bitte einen gültigen HTML-Dateinamen verwenden. customer.html ist geschützt.");return;}const all=JSON.parse(localStorage.getItem("pk_studio_page_drafts_v1")||"[]");if(all.some(x=>x.name===name)){status("Für diesen Dateinamen existiert bereits ein Entwurf.");return;}all.push({name,title,html:"<!doctype html>\n<html lang=\"de\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>"+title.replace(/[<>]/g,"")+"</title>\n<link rel=\"stylesheet\" href=\"pk-shared.css\">\n</head>\n<body>\n<main><h1>"+title.replace(/[<>]/g,"")+"</h1><p>Neuer Seiteninhalt</p></main>\n</body>\n</html>",created:new Date().toISOString()});localStorage.setItem("pk_studio_page_drafts_v1",JSON.stringify(all));status("Lokaler Seitenentwurf angelegt. Noch nicht veröffentlicht.");};
      $("pkus-page-list").onclick=()=>{const all=JSON.parse(localStorage.getItem("pk_studio_page_drafts_v1")||"[]");$("pkus-page-items").innerHTML=all.map((p,i)=>'<div class="pkus-note"><b>'+esc(p.name)+'</b> – '+esc(p.title)+' <button data-preview-page="'+i+'">Vorschau</button> <button data-delete-page="'+i+'">Entwurf löschen</button></div>').join("")||"Keine Seitenentwürfe";$("pkus-page-items").onclick=e=>{const pv=e.target.closest("[data-preview-page]"),del=e.target.closest("[data-delete-page]");if(pv){const p=all[+pv.dataset.previewPage];frame.srcdoc=p.html;status("Lokale Vorschau: "+p.name);}if(del){if(confirm("Diesen lokalen Seitenentwurf löschen?")){all.splice(+del.dataset.deletePage,1);localStorage.setItem("pk_studio_page_drafts_v1",JSON.stringify(all));$("pkus-page-list").click();}}};};
    }else if(cat==="media"){
      const selected=getSelected();
      const isImage=selected?.tagName==="IMG";
      const mediaId=isImage?(selected.getAttribute("data-pk-media-id")||""):"";
      fields("Bilder und Medien",'<p>Bild direkt in diesem Fenster bearbeiten. Ziehe den Zuschneiderahmen mit Maus oder Finger an die gewünschte Stelle.</p><div class="pkus-fields">'+input("Alternativtext","media-alt",isImage?(selected.alt||""):"")+input("Bildbreite (px)","media-width",isImage?(selected.style.width||selected.width||""):"")+input("Bildhöhe (px)","media-height",isImage?(selected.style.height||selected.height||""):"")+select("Bilddarstellung","media-fit",[["contain","Ganzes Bild zeigen"],["cover","Fläche ausfüllen"],["fill","Verzerren"],["none","Originalgröße"]],isImage?(selected.style.objectFit||"contain"):"contain")+input("Eckenradius (px)","media-radius",isImage?(parseFloat(selected.style.borderRadius)||0):0)+input("Abstand (px)","media-gap",isImage?(parseFloat(selected.style.margin)||0):0)+'</div><div class="pkus-actions"><button id="pkus-media-apply">Bild-Einstellungen übernehmen</button><button id="pkus-media-edit" '+(!mediaId?'disabled':'')+'>Zuschneiden, drehen und spiegeln</button><button id="pkus-media-library">Medienbibliothek öffnen</button></div><div id="pkus-inline-image-editor" class="pkus-inline-image-editor"></div>',isImage?(mediaId?"Bildwerkzeuge sind direkt hier verfügbar.":"Für dieses Bild ist noch keine dauerhafte Medien-ID hinterlegt. Bitte zuerst über die Medienbibliothek übernehmen."):"Bitte zuerst ein Bild in der Vorschau anklicken und danach diese Kategorie erneut öffnen.");
      $("pkus-media-apply").onclick=()=>apply(e=>{if(e.tagName!=="IMG"){status("Bitte ein Bild in der Vorschau auswählen.");return;}e.alt=$("media-alt").value;e.style.width=$("media-width").value.trim()?Math.max(1,Number.parseFloat($("media-width").value))+"px":"";e.style.height=$("media-height").value.trim()?Math.max(1,Number.parseFloat($("media-height").value))+"px":"";e.style.objectFit=$("media-fit").value;e.style.borderRadius=Math.max(0,Number($("media-radius").value)||0)+"px";e.style.margin=Math.max(0,Number($("media-gap").value)||0)+"px";});
      const openMedia=()=>{const nav=document.querySelector('[data-pkw-nav="Medien & Dateien"]');if(nav){nav.click();const section=document.querySelector('[data-pkw-page="Medien & Dateien"]');section?.scrollIntoView({behavior:"smooth",block:"start"});status("Medienbibliothek geöffnet.");}else status("Die Medienbibliothek ist auf dieser Seite nicht verfügbar.");};
      $("pkus-media-library").onclick=openMedia;
      $("pkus-media-edit").onclick=async()=>{const target=$("pkus-inline-image-editor");if(!mediaId){status("Dieses Bild besitzt noch keine Medien-ID. Bitte zuerst aus der Medienbibliothek einsetzen.");return;}if(typeof window.__pkOpenMediaEditor!=="function"){status("Bildbearbeitung ist noch nicht geladen. Bitte Seite neu laden.");return;}const b=$("pkus-media-edit");b.disabled=true;b.textContent="Bild wird geladen …";try{await window.__pkOpenMediaEditor(mediaId,target);status("Bildbearbeitung ist bereit. Änderungen werden als neue Version gespeichert.");}catch(err){status("Bildbearbeitung konnte nicht geöffnet werden: "+(err.message||err));}finally{b.disabled=false;b.textContent="Zuschneiden, drehen und spiegeln";}};

    }else if(cat==="sections"){
      fields("Seitenbereiche",'<p>Wähle einen Bereich. Er wird in der großen Vorschau markiert und anschließend mit den übrigen Werkzeugen bearbeitet.</p><div class="pkus-actions"><button data-pk-section="header">Kopfbereich</button><button data-pk-section="footer">Fußbereich</button><button data-pk-section="nav">Navigation</button><button data-pk-section="main">Main / Inhalt</button></div>',"Die Auswahl sucht den passenden Bereich der aktuell geladenen Vorschau. Nicht vorhandene Bereiche werden gemeldet.");
      content.querySelectorAll("[data-pk-section]").forEach(b=>b.addEventListener("click",()=>document.dispatchEvent(new CustomEvent("pk-studio-select-section",{detail:{section:b.dataset.pkSection}}))));
    }else if(cat==="navigation"){
      fields("Navigation",'<p>Die Navigation wird zentral über navigation.js, navigation.css und die rollenbezogenen Navigationsdateien gesteuert.</p><div class="pkus-actions"><button id="pkus-open-nav">Navigationsdateien öffnen</button></div>',"Änderungen an Navigation und Rollenmenüs müssen im Quellcode geprüft werden; die Vorschau allein ändert keine Berechtigungen.");
      $("pkus-open-nav").onclick=()=>{switchTab("code");const b=fileEditor.querySelector('[data-path="navigation.js"]');if(b)b.click();};
    }else if(cat==="responsive"){
      fields("PC / Tablet / Handy",'<div class="pkus-fields">'+select("Ansicht","device-view",[["PC","PC"],["Tablet","Tablet"],["Handy","Handy"]],$("websiteStudioDevice")?.value||"PC")+'</div><div class="pkus-actions"><button id="pkus-device-apply">Ansicht übernehmen</button></div>');
      $("pkus-device-apply").onclick=()=>{const s=$("websiteStudioDevice");if(s){s.value=$("device-view").value;s.dispatchEvent(new Event("change",{bubbles:true}));status("Vorschauansicht geändert.");}};
    }else if(cat==="code"){
      fields("HTML / CSS / JavaScript",'<p>Quelltext wird im integrierten Datei-Editor bearbeitet. Der Editor bleibt lokal und bietet Schreibschutz, Suche, Ersetzen, Rückgängig, Vorschau und Prüfung.</p><div class="pkus-actions"><button id="pkus-open-files">Datei-Editor öffnen</button><button id="pkus-open-html">Markiertes Element im HTML zeigen</button><button id="pkus-open-css">CSS-Datei öffnen</button><button id="pkus-open-js">JavaScript-Datei öffnen</button></div>');
      $("pkus-open-files").onclick=()=>switchTab("code");
      $("pkus-open-html").onclick=()=>{if(!getSelected()){status("Bitte zuerst ein Element in der Vorschau markieren.");return;}codeButton?.click();};
      $("pkus-open-css").onclick=()=>{switchTab("code");fileEditor.querySelector('[data-path="pk-shared.css"]')?.click();};
      $("pkus-open-js").onclick=()=>{switchTab("code");fileEditor.querySelector('[data-path="navigation.js"]')?.click();};
    }else if(cat==="save"){
      fields("Speichern und Prüfen",'<p>Die Seitenvorschau wird lokal gehalten. Quelltextdateien können über den integrierten Datei-Editor lokal gespeichert und geprüft werden.</p><div class="pkus-actions"><button id="pkus-save-local">Lokalen Entwurf speichern</button><button id="pkus-check-page">Seite prüfen</button><button id="pkus-undo">Rückgängig</button></div>',"Eine Veröffentlichung nach GitHub erfolgt nicht automatisch. Vorhandene Freigabewege und Prüfungen bleiben bestehen.");
      $("pkus-save-local").onclick=()=>$("pkElementSaveLocalButton")?.click();
      $("pkus-check-page").onclick=()=>$("pkElementCheckButton")?.click();
      $("pkus-undo").onclick=()=>$("pkElementUndoToolbar")?.click();
    }
  }
  ui.querySelectorAll("[data-cat]").forEach(b=>b.addEventListener("click",()=>{ui.querySelectorAll("[data-cat]").forEach(x=>x.classList.toggle("pk-active",x===b));render(b.dataset.cat);}));
  ui.querySelector('[data-cat="elements"]').click();
  $("pkus-menu").title="Öffnet die kompakten Bearbeitungskategorien";
  status("Gemeinsamer Arbeitsplatz geladen. Wähle ein Element oder eine Kategorie.");

  // Seitenprüfung: wertet die tatsächlich geladene Vorschau aus, ohne Verbindungen zu verändern.
  function openPageReport(){
    const d=doc();
    if(!d){status("Die Vorschau ist nicht erreichbar. Bitte Seite neu laden.");return;}
    const old=document.getElementById("pkus-page-report");
    if(old)old.remove();
    const pageUrl=d.location.href;
    const base=d.location.origin;
    const all=(selector)=>Array.from(d.querySelectorAll(selector));
    const links=all("a[href]").map(a=>({label:(a.textContent||a.getAttribute("aria-label")||"Link").trim().slice(0,100),url:a.href,kind:a.href.startsWith(base)?"Intern":"Extern"}));
    const styles=all('link[rel~="stylesheet"][href]').map(x=>x.href);
    const scripts=all("script[src]").map(x=>x.src);
    const images=all("img[src]").map(x=>({url:x.currentSrc||x.src,alt:x.alt||"Ohne Alternativtext"}));
    const frames=all("iframe[src]").map(x=>x.src);
    const forms=all("form").map(x=>({action:x.action||pageUrl,method:(x.method||"get").toUpperCase()}));
    const inlineStyles=all("style").length;
    const inlineScripts=all("script:not([src])").length;
    const refs=[];
    const source=(d.documentElement?d.documentElement.outerHTML:"");
    ["supabase","stripe","api.","fetch(","XMLHttpRequest","websocket"].forEach(term=>{if(source.toLowerCase().includes(term.toLowerCase()))refs.push(term);});
    const supabaseWindow=d.defaultView||d.parent;
    const supabaseClient=supabaseWindow.__pkUnifiedSupabase||supabaseWindow.supabaseClient;
    const supabaseUrlPresent=!!supabaseWindow.PK_SUPABASE_URL;
    const supabaseKeyPresent=!!supabaseWindow.PK_SUPABASE_KEY;
    const overlay=document.createElement("div");
    overlay.id="pkus-page-report";
    overlay.style.cssText="position:fixed;inset:0;z-index:2147483000;background:rgba(10,25,38,.68);display:flex;align-items:center;justify-content:center;padding:16px;font:14px Arial,sans-serif;color:#172b3b";
    const panel=document.createElement("div");
    panel.style.cssText="background:#fff;border:2px solid #bd984f;border-radius:12px;width:min(900px,96vw);max-height:90vh;overflow:auto;padding:18px;box-shadow:0 12px 40px #0005";
    const head=document.createElement("div");
    head.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:12px;position:sticky;top:-18px;background:#fff;padding:4px 0 12px;border-bottom:1px solid #d5e2e9";
    const title=document.createElement("h2");title.textContent="Prüfbericht der geladenen Seite";title.style.margin="0";
    const close=document.createElement("button");close.type="button";close.textContent="Schließen";close.style.cssText="padding:8px 12px;border:1px solid #bd984f;border-radius:7px;background:#e7f3fa;cursor:pointer";
    close.addEventListener("click",()=>overlay.remove());
    head.append(title,close);panel.append(head);
    const summary=document.createElement("p");
    summary.textContent="Seite: "+(d.title||"(ohne Seitentitel)")+" | URL: "+pageUrl+" | Geprüft: "+new Date().toLocaleString("de-DE");
    panel.append(summary);
    const counts=document.createElement("p");
    counts.textContent="Interne Links: "+links.filter(x=>x.kind==="Intern").length+" · Externe Links: "+links.filter(x=>x.kind==="Extern").length+" · CSS-Dateien: "+styles.length+" · JS-Dateien: "+scripts.length+" · Bilder: "+images.length+" · iFrames: "+frames.length+" · Formulare: "+forms.length+" · Inline-CSS: "+inlineStyles+" · Inline-JavaScript: "+inlineScripts;
    panel.append(counts);
    function section(name,items,format){
      const h=document.createElement("h3");h.textContent=name;h.style.cssText="margin:18px 0 6px;color:#183448";panel.append(h);
      const list=document.createElement("ul");list.style.cssText="margin:0;padding-left:22px;overflow-wrap:anywhere";
      if(!items.length){const li=document.createElement("li");li.textContent="Keine Einträge gefunden.";list.append(li);}
      items.forEach(item=>{const li=document.createElement("li");li.textContent=format(item);list.append(li);});
      panel.append(list);
    }
    section("Interne und externe Links",links,x=>x.kind+" · "+x.label+" — "+x.url);
    section("CSS-Dateien",styles,x=>x);
    section("JavaScript-Dateien",scripts,x=>x);
    section("Bilder und Medien",images,x=>x.alt+" — "+x.url);
    section("Eingebettete Seiten (iFrames)",frames,x=>x);
    section("Formulare",forms,x=>x.method+" → "+x.action);
    section("Erkannte technische Hinweise",refs,x=>"Quelltext enthält Hinweis auf: "+x);
    const supabaseHeading=document.createElement("h3");
    supabaseHeading.textContent="Supabase-Verbindung";
    supabaseHeading.style.cssText="margin:18px 0 6px;color:#183448";
    panel.append(supabaseHeading);
    const supabaseStatus=document.createElement("ul");
    supabaseStatus.style.cssText="margin:0;padding-left:22px;overflow-wrap:anywhere";
    const addSupabaseStatus=(label,value)=>{const li=document.createElement("li");li.textContent=label+": "+value;supabaseStatus.append(li);};
    addSupabaseStatus("Projekt-URL in der geladenen Seite",supabaseUrlPresent?"Vorhanden":"Nicht gefunden");
    addSupabaseStatus("Zugriffsschlüssel",supabaseKeyPresent?"Vorhanden (wird aus Sicherheitsgründen nicht angezeigt)":"Nicht gefunden");
    addSupabaseStatus("Initialisierter Supabase-Client",supabaseClient?"Gefunden":"Nicht gefunden");
    const sessionLine=document.createElement("li");sessionLine.textContent="Anmeldesitzung: Prüfung läuft …";supabaseStatus.append(sessionLine);
    const databaseLine=document.createElement("li");databaseLine.textContent="Datenbank-Lesezugriff (business_areas): Prüfung läuft …";supabaseStatus.append(databaseLine);
    panel.append(supabaseStatus);
    if(supabaseClient){
      (async()=>{
        try{
          if(!supabaseClient.auth||typeof supabaseClient.auth.getSession!=="function") throw new Error("AUTH_UNAVAILABLE");
          const sessionResult=await supabaseClient.auth.getSession();
          if(sessionResult.error) sessionLine.textContent="Anmeldesitzung: Fehler bei der Sitzungsprüfung";
          else sessionLine.textContent="Anmeldesitzung: "+(sessionResult.data?.session?"Aktive Sitzung vorhanden":"Keine aktive Sitzung");
        }catch(error){
          sessionLine.textContent="Anmeldesitzung: Prüfung nicht möglich";
        }
        try{
          const queryResult=await supabaseClient.from("business_areas").select("id").limit(1);
          if(queryResult.error){
            const code=queryResult.error.code||queryResult.error.status||"";
            databaseLine.textContent="Datenbank-Lesezugriff (business_areas): Nicht erfolgreich"+(code?" (Code: "+String(code).slice(0,30)+")":"")+" – Berechtigung/RLS oder Abfrage prüfen";
          }else{
            databaseLine.textContent="Datenbank-Lesezugriff (business_areas): Erfolgreich (lesender Test, keine Änderung)";
          }
        }catch(error){
          databaseLine.textContent="Datenbank-Lesezugriff (business_areas): Technischer Fehler beim lesenden Test";
        }
      })();
    }else{
      sessionLine.textContent="Anmeldesitzung: Nicht geprüft – Supabase-Client fehlt";
      databaseLine.textContent="Datenbank-Lesezugriff: Nicht geprüft – Supabase-Client fehlt";
    }
    const note=document.createElement("p");
    note.style.cssText="margin-top:18px;padding:10px;background:#fff6df;border-left:4px solid #bd984f";
    note.textContent="Sicherheit und Aussagekraft: Der Zugriffsschlüssel wird niemals angezeigt. Der Datenbanktest liest höchstens eine Zeile aus business_areas und verändert keine Daten. Ein fehlgeschlagener Lesezugriff kann an RLS/Berechtigungen oder an der Abfrage liegen; er beweist allein keinen Ausfall der gesamten Supabase-Verbindung. Andere Tabellen, Schreibrechte und Formulare werden dadurch nicht getestet.";
    panel.append(note);
    overlay.append(panel);
    overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.remove();});
    document.addEventListener("keydown",function escReport(e){if(e.key==="Escape"&&document.getElementById("pkus-page-report")){overlay.remove();document.removeEventListener("keydown",escReport);}});
    document.body.append(overlay);
  }
  const pageCheckButton=$("pkElementCheckButton");
  pageCheckButton?.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openPageReport();},true);

})();