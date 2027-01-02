/* PARTNERKONTOR – GitHub-ähnlicher Dateieditor (lokaler Entwurfsmodus) */
(() => {
  "use strict";
  const files = [
    "index.html","index-mit-icon.html","ueber-uns.html","geschaeftsbereiche.html","kontakt.html",
    "login.html","registrierung.html","kundenregistrierung.html","partnerbewerbung.html","admin.html",
    "kundenmuster-navigation.html","oeffentliche-navigation.html","kunden-navigation.html",
    "partner-navigation.html","admin-navigation.html","pk-layout.html","pk-shared.css","navigation.js",
    "navigation.css","platform-workshop.js","platform-workshop.css","website-studio-element-editor.js",
    "website-studio-github-editor.js","supabase.js"
  ];
  const protectedFiles = new Set(["customer.html"]);
  const $ = (id) => document.getElementById(id);
  const state = { path: "index.html", source: "", original: "", timer: null };
  const key = () => "pk_editor_draft_v1:partnerkontor:" + state.path;
  const panel = document.createElement("section");
  panel.id = "pk-github-style-editor";
  panel.innerHTML = `
  <style>
  #pk-github-style-editor{position:fixed;top:170px;left:calc(50% - 330px);width:min(660px,calc(100vw - 24px));height:min(600px,calc(100vh - 190px));min-width:340px;min-height:260px;max-width:calc(100vw - 12px);max-height:calc(100vh - 105px);margin:0;border:2px solid #b58a36;border-radius:9px;overflow:auto;resize:both;background:#fff;color:#1f2937;z-index:100000;box-shadow:0 12px 34px rgba(16,43,64,.28)}
  #pk-github-style-editor .ghe-head{cursor:move;user-select:none;touch-action:none}
  #pk-github-style-editor .ghe-work{height:calc(100% - 60px);min-height:0;grid-template-columns:145px minmax(0,1fr)}
  #pk-github-style-editor .ghe-files{min-width:0}
  #pk-github-style-editor .ghe-main{min-height:0;overflow:hidden}
  #pk-github-style-editor .ghe-code{min-height:0;flex:1}
  #pk-github-style-editor .ghe-code.ghe-window{height:100%;min-height:0;max-height:none}
  #pk-github-style-editor .ghe-code textarea{min-height:0}
  #pk-github-style-editor .CodeMirror{height:100%}
  #pk-github-style-editor .ghe-status{flex:0 0 auto}
  #pk-github-style-editor *{box-sizing:border-box}
  #pk-github-style-editor .ghe-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#f6f8fa;border-bottom:1px solid #d1d9e0;flex-wrap:wrap}
  #pk-github-style-editor .ghe-work{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:570px}
  #pk-github-style-editor .ghe-files{background:#f6f8fa;border-right:1px solid #d1d9e0;padding:12px;overflow:auto}
  #pk-github-style-editor .ghe-files button{display:block;width:100%;text-align:left;padding:7px 9px;margin:2px 0;border:0;border-radius:5px;background:transparent;color:#24292f;cursor:pointer}
  #pk-github-style-editor .ghe-files button[aria-current=true]{background:#dbeafe;color:#123e67;font-weight:700}
  #pk-github-style-editor .ghe-main{min-width:0;display:flex;flex-direction:column}
  #pk-github-style-editor .ghe-tools{display:flex;gap:7px;align-items:center;flex-wrap:wrap;padding:10px;border-bottom:1px solid #d1d9e0}
  #pk-github-style-editor input,#pk-github-style-editor select{padding:7px;border:1px solid #afb8c1;border-radius:5px;max-width:100%}
  #pk-github-style-editor .ghe-code{display:grid;grid-template-columns:52px minmax(0,1fr);min-height:440px;background:#fff;overflow:hidden}
  #pk-github-style-editor .ghe-code.ghe-window{height:520px;min-height:300px;max-height:80vh;resize:vertical;overflow:auto}
  #pk-github-style-editor .ghe-code.ghe-window textarea{height:100%;min-height:0;resize:none;overflow:auto}
  #pk-github-style-editor .ghe-code.ghe-window .ghe-lines{height:100%;min-height:0}
  #pk-github-style-editor .ghe-lines{margin:0;padding:12px 8px;text-align:right;white-space:pre;overflow:hidden;color:#8c959f;background:#f6f8fa;border-right:1px solid #d1d9e0;font:13px/1.55 ui-monospace,monospace;user-select:none}
  #pk-github-style-editor textarea{width:100%;min-height:440px;resize:vertical;border:0;outline:0;padding:12px;background:#fff;color:#24292f;font:13px/1.55 ui-monospace,monospace;white-space:pre;tab-size:2}
  #pk-github-style-editor .CodeMirror{height:520px;font:13px/1.55 ui-monospace,monospace;border:0}
  #pk-github-style-editor .CodeMirror-gutters{background:#f6f8fa;border-right:1px solid #d1d9e0}
  #pk-github-style-editor .ghe-status{padding:9px 12px;border-top:1px solid #d1d9e0;background:#f6f8fa;font-size:13px}
  #pk-github-style-editor button.ghe-action{border:1px solid #afb8c1;border-radius:6px;background:#fff;padding:7px 11px;cursor:pointer}
  #pk-github-style-editor button.ghe-action.is-selected,
  #pk-github-style-editor button.ghe-action[aria-pressed="true"]{background:#e8f3fb;border-color:#b58a36;box-shadow:0 3px 0 #b58a36,0 5px 9px rgba(0,0,0,.16);transform:translateY(-2px);font-weight:700}
  #pk-github-style-editor button.ghe-action:focus-visible{outline:2px solid #b58a36;outline-offset:2px}
  #pk-github-style-editor button.ghe-primary{background:#1f6feb;color:#fff;border-color:#1f6feb}
  @media(max-width:720px){#pk-github-style-editor{left:8px;top:110px;width:calc(100vw - 16px);height:min(72vh,620px);min-width:0}#pk-github-style-editor .ghe-work{grid-template-columns:1fr}#pk-github-style-editor .ghe-files{border-right:0;border-bottom:1px solid #d1d9e0;max-height:150px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}
  </style>
  <div class="ghe-head"><div><strong>Datei-Editor</strong><div style="font-size:12px;color:#57606a">GitHub-ähnliche Arbeitsoberfläche · Änderungen bleiben zunächst lokal</div></div><span id="ghe-file-state">Keine Datei geladen</span></div>
  <div class="ghe-work">
    <nav class="ghe-files" aria-label="Projektdateien"><strong>Dateien</strong><div id="ghe-file-list"></div></nav>
    <div class="ghe-main">
      <div class="ghe-tools">
        <input id="ghe-search" placeholder="Suchen…" aria-label="Suchen">
        <input id="ghe-replace" placeholder="Ersetzen durch" aria-label="Ersetzen durch">
        <button class="ghe-action" id="ghe-find-next">Weiter</button>
        <button class="ghe-action" id="ghe-replace-all">Alle ersetzen</button>
        <button class="ghe-action" id="ghe-undo">Rückgängig</button>
        <button class="ghe-action" id="ghe-view-mode" aria-pressed="false">Fensteransicht</button>
        <button class="ghe-action" id="ghe-write-lock" aria-pressed="false">Schreibschutz: Aus</button>
        <button class="ghe-action" id="ghe-save">Lokal speichern</button>
        <button class="ghe-action" id="ghe-preview">Entwurf ansehen</button>
        <button class="ghe-action" id="ghe-diff">Unterschiede anzeigen</button>
        <button class="ghe-action ghe-primary" id="ghe-check">Datei prüfen</button>
      </div>
      <div class="ghe-code" id="ghe-editor-host"><pre class="ghe-lines" id="ghe-line-numbers">1</pre><textarea id="ghe-source" spellcheck="false" aria-label="Quellcode bearbeiten"></textarea></div>
      <iframe id="ghe-preview-frame" title="Lokale Entwurfsvorschau" sandbox="allow-forms allow-scripts" style="display:none;width:100%;height:520px;border:0;border-top:1px solid #d1d9e0;background:white"></iframe>
      <pre id="ghe-diff-view" style="display:none;max-height:520px;overflow:auto;white-space:pre-wrap;padding:14px;background:#f6f8fa"></pre>
      <div class="ghe-status" id="ghe-status" role="status">Bitte links eine Datei auswählen.</div>
    </div>
  </div>`;
  // Eigenständiges Dateieditor-Fenster: über die Titelleiste verschieben, an der Ecke skalieren.
  let gheDrag=null;
  const gheHead=panel.querySelector(".ghe-head");
  gheHead.addEventListener("pointerdown",e=>{
    if(e.target.closest("button,input,select,a"))return;
    const r=panel.getBoundingClientRect();
    gheDrag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};
    gheHead.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  gheHead.addEventListener("pointermove",e=>{
    if(!gheDrag)return;
    const left=Math.max(0,Math.min(window.innerWidth-panel.offsetWidth,gheDrag.left+e.clientX-gheDrag.x));
    const top=Math.max(0,Math.min(window.innerHeight-90,gheDrag.top+e.clientY-gheDrag.y));
    panel.style.left=left+"px";panel.style.top=top+"px";
  });
  const gheStopDrag=()=>{gheDrag=null;};
  gheHead.addEventListener("pointerup",gheStopDrag);
  gheHead.addEventListener("pointercancel",gheStopDrag);
  panel.addEventListener("click",e=>{const b=e.target.closest("button.ghe-action, .ghe-files button");if(!b||b.disabled)return;panel.querySelectorAll("button.ghe-action.is-selected, .ghe-files button.is-selected").forEach(x=>x.classList.remove("is-selected"));b.classList.add("is-selected");});
  const anchor = $("websiteStudioSection");
  if (!anchor || $("pk-github-style-editor")) return;
  const previewPanel = anchor.querySelector("#websiteStudioFrameWrap")?.closest(".panel");
  (previewPanel || anchor).insertAdjacentElement("afterend", panel);
  const list=$("ghe-file-list"), code=$("ghe-source"), lines=$("ghe-line-numbers"), status=$("ghe-status");
  let cm=null;
  let writeLocked=false;
  let windowMode=false;
  function getValue(){return cm?cm.getValue():code.value;}
  function setValue(v){if(cm)cm.setValue(v);code.value=v;refreshLines();}
  function syncValue(){if(cm)code.value=cm.getValue();}
  let undo=[];
  function setStatus(s){status.textContent=s;}
  function refreshLines(){const n=code.value.split("\n").length;lines.textContent=Array.from({length:n},(_,i)=>i+1).join("\n");}
  function draftKey(path){return "pk_editor_draft_v1:partnerkontor:"+path;}
  function markActive(){[...list.querySelectorAll("button")].forEach(b=>b.setAttribute("aria-current",String(b.dataset.path===state.path)));}
  async function load(path){
    if(protectedFiles.has(path)){setStatus("Diese Datei ist geschützt und wird hier nicht bearbeitet.");return;}
    syncValue(); if(state.path && code.value!==state.source){if(!confirm("Ungespeicherte Änderungen verwerfen und Datei wechseln?"))return;}
    state.path=path; $("ghe-file-state").textContent=path; markActive(); code.value="Lade Datei …";
    try{
      const response=await fetch("https://raw.githubusercontent.com/Thilo1908/partnerkontor/main/"+path.split("/").map(encodeURIComponent).join("/"),{cache:"no-store"});
      if(!response.ok)throw new Error("GitHub antwortet mit "+response.status);
      const text=await response.text(); state.original=text;
      const saved=localStorage.getItem(draftKey(path)); code.value=saved===null?text:saved;
      state.source=code.value; undo=[];refreshLines();
      setStatus(saved===null?"Datei aus dem aktuellen GitHub-Hauptzweig geladen. Änderungen werden erst nach „Lokal speichern“ als Entwurf gesichert.":"Lokaler Entwurf wiederhergestellt.");
    }catch(e){code.value="";refreshLines();setStatus("Datei konnte nicht geladen werden: "+e.message);}
  }
  files.forEach(path=>{const b=document.createElement("button");b.type="button";b.textContent=path;b.dataset.path=path;b.addEventListener("click",()=>load(path));list.append(b);});
  code.addEventListener("input",()=>{if(writeLocked)return;refreshLines();$("ghe-file-state").textContent=state.path+" · geändert";$("ghe-preview-frame").style.display="none";$("ghe-diff-view").style.display="none";$("ghe-editor-host").style.display="grid";});
  code.addEventListener("scroll",()=>{lines.scrollTop=code.scrollTop;});
  code.addEventListener("keydown",e=>{if(writeLocked){e.preventDefault();return;}if(e.key==="Tab"){e.preventDefault();const a=code.selectionStart,b=code.selectionEnd;code.setRangeText("  ",a,b,"end");refreshLines();}});
  $("ghe-view-mode").addEventListener("click",()=>{windowMode=!windowMode;$("ghe-editor-host").classList.toggle("ghe-window",windowMode);$("ghe-view-mode").textContent=windowMode?"Textansicht":"Fensteransicht";$("ghe-view-mode").setAttribute("aria-pressed",String(windowMode));setStatus(windowMode?"Fensteransicht: Höhe am unteren Rand des Editors mit der Maus veränderbar.":"Textansicht: Der Editor wird wieder in seiner längeren Darstellung angezeigt.");});
  $("ghe-write-lock").addEventListener("click",()=>{writeLocked=!writeLocked;code.readOnly=writeLocked;if(cm)cm.setOption("readOnly",writeLocked);["ghe-replace-all","ghe-save","ghe-undo"].forEach(id=>{const el=$(id);if(el)el.disabled=writeLocked||(id==="ghe-undo"&&!undo.length);});$("ghe-write-lock").textContent=writeLocked?"Schreibschutz: Ein":"Schreibschutz: Aus";$("ghe-write-lock").setAttribute("aria-pressed",String(writeLocked));setStatus(writeLocked?"Schreibschutz eingeschaltet. Der Quelltext kann gelesen und kopiert, aber nicht verändert werden.":"Schreibschutz ausgeschaltet. Der Quelltext kann wieder bearbeitet werden.");});

  $("ghe-save").addEventListener("click",()=>{if(writeLocked)return;syncValue();try{localStorage.setItem(draftKey(state.path),code.value);state.source=code.value;$("ghe-file-state").textContent=state.path+" · lokal gespeichert";setStatus("Entwurf lokal in diesem Browser gespeichert. GitHub wurde nicht verändert.");}catch(e){setStatus("Lokales Speichern fehlgeschlagen: "+e.message);}});
  $("ghe-undo").addEventListener("click",()=>{if(writeLocked||!undo.length)return;setValue(undo.pop());setStatus("Letzter Bearbeitungsschritt rückgängig gemacht.");});
  $("ghe-preview").addEventListener("click",()=>{syncValue();if(!state.path.endsWith(".html")){setStatus("Eine Vorschau ist nur für HTML-Dateien verfügbar.");return;}const frame=$("ghe-preview-frame"),diff=$("ghe-diff-view"),host=$("ghe-editor-host");try{if(state.previewUrl)URL.revokeObjectURL(state.previewUrl);const blob=new Blob([code.value],{type:"text/html;charset=utf-8"});state.previewUrl=URL.createObjectURL(blob);frame.src=state.previewUrl;frame.style.display="block";host.style.display="none";diff.style.display="none";setStatus("Lokale HTML-Entwurfsvorschau. Änderungen sind nicht veröffentlicht.");}catch(e){setStatus("Vorschau konnte nicht erstellt werden: "+e.message);}});
  $("ghe-diff").addEventListener("click",()=>{syncValue();const original=state.original.split("\\n"),current=code.value.split("\\n"),out=["Vergleich: veröffentlichte Datei und aktueller Editorinhalt",""];const max=Math.max(original.length,current.length);for(let i=0;i<max;i++){if(original[i]===current[i])continue;if(original[i]!==undefined)out.push("- "+(i+1)+": "+original[i]);if(current[i]!==undefined)out.push("+ "+(i+1)+": "+current[i]);}const view=$("ghe-diff-view");view.textContent=out.length===2?"Keine Unterschiede gefunden.":out.join("\\n");view.style.display="block";$("ghe-preview-frame").style.display="none";$("ghe-editor-host").style.display="none";setStatus(out.length===2?"Keine Unterschiede gefunden.":"Unterschiede werden angezeigt. Der GitHub-Stand bleibt unverändert.");});
  $("ghe-file-list").addEventListener("click",()=>{ $("ghe-editor-host").style.display="grid";$("ghe-preview-frame").style.display="none";$("ghe-diff-view").style.display="none";});
  $("ghe-find-next").addEventListener("click",()=>{const q=$("ghe-search").value;if(!q)return;let i=code.value.indexOf(q,code.selectionEnd);if(i<0)i=code.value.indexOf(q);if(i>=0){code.focus();code.setSelectionRange(i,i+q.length);const before=code.value.slice(0,i).split("\n").length;code.scrollTop=Math.max(0,(before-5)*20);setStatus("Fundstelle markiert.");}else setStatus("Suchtext nicht gefunden.");});
  $("ghe-replace-all").addEventListener("click",()=>{const q=$("ghe-search").value;if(!q)return;const count=code.value.split(q).length-1;if(!count){setStatus("Keine Fundstellen gefunden.");return;}if(!confirm(count+" Fundstelle(n) ersetzen?"))return;syncValue();undo.push(code.value);setValue(code.value.split(q).join($("ghe-replace").value));setStatus(count+" Fundstelle(n) ersetzt. Bitte lokal speichern.");});
  $("ghe-check").addEventListener("click",()=>{syncValue();const value=code.value;const errors=[];const warnings=[];if(state.path.endsWith(".html")){if(!/<html\b/i.test(value))warnings.push("Kein <html>-Element gefunden.");if(!/<body\b/i.test(value))warnings.push("Kein <body>-Element gefunden.");if((value.match(/<script\b/gi)||[]).length!==(value.match(/<\/script>/gi)||[]).length)errors.push("Anzahl der script-Start- und Endtags stimmt nicht überein.");if((value.match(/<div\b/gi)||[]).length!==(value.match(/<\/div>/gi)||[]).length)warnings.push("Anzahl der div-Tags ist unterschiedlich; bitte prüfen.");}else if(state.path.endsWith(".js")){try{new Function(value);}catch(e){errors.push("JavaScript-Syntax: "+e.message);}}else if(state.path.endsWith(".css")){try{const sheet=new CSSStyleSheet();sheet.replaceSync(value);}catch(e){errors.push("CSS-Syntax: "+e.message);}}
    setStatus(errors.length?"Prüfung: "+errors.length+" Fehler. "+errors.join(" | "):"Prüfung ohne erkannte Syntaxfehler abgeschlossen."+(warnings.length?" Hinweise: "+warnings.join(" | "):""));});
  refreshLines();
})();
