/* PARTNERKONTOR – visueller Element-Editor
   Elementauswahl und Quellcodeansicht für die gleichursprüngliche Vorschau.
   Änderungen an Seiteninhalten werden hier nicht gespeichert oder veröffentlicht.
*/
(() => {
  "use strict";
  const frame = document.getElementById("websiteStudioFrame");
  const wrap = document.getElementById("websiteStudioFrameWrap");
  const pageSelect = document.getElementById("websiteStudioPage");
  if (!frame || !wrap || !pageSelect || document.getElementById("pkElementEditorToolbar")) return;

  let selecting = false;
  let directEditing = false;
  let selectedElement = null;
  let activeDocument = null;
  let draftTimer = null;
  const LOCAL_DRAFT_PREFIX = "pk_studio_local_page_draft_v1:";

  const style = document.createElement("style");
  style.textContent = `
    #pkElementEditorToolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0}
    #pkElementEditorToolbar button{border:1px solid #bd984f;border-radius:9px;padding:9px 13px;background:#e7f3fa;color:#183448;font-weight:700;cursor:pointer}
    #pkElementEditorToolbar button[aria-pressed="true"]{background:#183448;color:white}
    #pkElementEditorToolbar button:disabled{opacity:.45;cursor:not-allowed}
    #pkElementEditorToolbar #pkElementDirectEditButton[aria-pressed="true"]{background:#183448;color:#fff;border-color:#e0a629}
    #pkElementEditorStatus{font-size:12px;color:#29495d}
    #pkElementEditorHeadingRow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
    #pkElementCodeDialog{position:fixed;top:12vh;left:43vw;right:auto;bottom:auto;width:55vw;height:76vh;z-index:30000;background:#f5f9fc;border:2px solid #bd984f;border-radius:14px;box-shadow:0 12px 50px #102b4055;display:none;grid-template-rows:auto auto minmax(0,1fr);overflow:hidden;resize:both;min-width:320px;min-height:260px}
    #pkElementCodeDialog.open{display:grid}
    #pkElementCodeDialog header{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 16px;background:#dceef7;cursor:move;user-select:none;touch-action:none} #pkElementCodeDialog header button{cursor:pointer;touch-action:auto}
    #pkElementCodeDialog nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid #c8d8e2}
    #pkElementCodeDialog button,#pkElementCodeDialog select{border:1px solid #9aafbd;border-radius:8px;padding:8px 12px;background:white;color:#183448;cursor:pointer}
    #pkElementCodeDialog pre{margin:0;padding:16px;min-height:0;max-height:100%;overflow:auto;white-space:pre;tab-size:2;background:#142534;color:#a9d8ff;font:13px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}
    #pkElementCodeDialog nav button[aria-pressed="true"]{background:#183448;color:#fff;border-color:#183448;box-shadow:0 0 0 2px #e0a629 inset}\n    #pkElementCodeDialog .pk-code-count{margin-left:auto;font-size:12px;color:#42596a}
    #pkElementCodeDialog .pk-code-body{min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}
    #pkElementCodeDialog .pk-code-note{padding:8px 14px;color:#42596a;font-size:12px}
    #pkElementCodeOutput .pk-code-selected{background:rgba(66,145,205,.34);outline:1px solid #6fa8d4;border-radius:3px}
    #pkElementCodeOutput .pk-code-word{background:#f4c84b;color:#172b3a;font-weight:800;border-radius:3px;padding:0 2px}
    #pkElementHtmlEditor::selection{background:#2f79b8;color:#fff}
    #pkElementHtmlSelectionCode .pk-code-selected{background:rgba(66,145,205,.45);outline:1px solid #6fa8d4;border-radius:3px}
    @media(max-width:700px){#pkElementCodeDialog{top:2vh;left:2vw;width:96vw;height:90vh}#pkElementCodeDialog header{align-items:center;flex-direction:row}}
  `;
  document.head.appendChild(style);

  const toolbar = document.createElement("div");
  toolbar.id = "pkElementEditorToolbar";
  toolbar.innerHTML = `
    <button type="button" id="pkElementPageButton">Seite auswählen</button>
    <button type="button" id="pkElementSelectButton" aria-pressed="false">Element markieren</button>
    <button type="button" id="pkElementCheckButton">Seite prüfen</button>
    <button type="button" id="pkElementCodeButton" disabled>Code anzeigen</button>
    <button type="button" id="pkElementDirectEditButton" disabled aria-pressed="false">Direkt bearbeiten</button>
    <button type="button" id="pkElementSelectInEditorButton" aria-pressed="false">Element markieren</button>
    <button type="button" id="pkElementUndoToolbar" disabled>Rückgängig</button>
    <button type="button" id="pkElementSaveLocalButton">Lokal speichern</button>
    <button type="button" id="pkElementReleaseButton">Freigabe / zu GitHub</button>
    <button type="button" id="pkElementClearButton" disabled>Auswahl aufheben</button>
    <span id="pkElementEditorStatus" role="status">Noch kein Element ausgewählt.</span>`;
  const pageHeading = document.getElementById("websiteStudioPageChoices")?.closest(".panel")?.querySelector("h3");
  if (pageHeading) {
    const row = document.createElement("div");
    row.id = "pkElementEditorHeadingRow";
    pageHeading.parentNode.insertBefore(row, pageHeading);
    row.append(pageHeading, toolbar);
  } else wrap.parentNode.insertBefore(toolbar, wrap);


  const checkButton=toolbar.querySelector("#pkElementCheckButton");
  let lastSuccessfulCheck=null;
  function currentPageSource(){return serializePreview();}
  async function checkCurrentPage(){
    const d=getDoc();
    const errors=[],warnings=[],passed=[];
    if(!d){errors.push("Vorschau ist nicht erreichbar (möglicherweise externe Domain).");return {ok:false,errors,warnings,passed};}
    const html=currentPageSource();
    if(!html){errors.push("Der HTML-Inhalt der Vorschau ist leer.");return {ok:false,errors,warnings,passed};}
    const parsed=new DOMParser().parseFromString(html,"text/html");
    if(!parsed.documentElement)errors.push("HTML-Dokumentstruktur fehlt.");
    else passed.push("HTML-Dokumentstruktur vorhanden");
    if(!parsed.head)errors.push("HEAD-Bereich fehlt.");
    if(!parsed.body)errors.push("BODY-Bereich fehlt.");
    const ids=[...parsed.querySelectorAll("[id]")].map(e=>e.id);
    const duplicates=ids.filter((id,i)=>ids.indexOf(id)!==i);
    [...new Set(duplicates)].forEach(id=>errors.push("Doppelte ID: "+id));
    if(!duplicates.length)passed.push("Keine doppelten Element-IDs");
    parsed.querySelectorAll("img").forEach((img,i)=>{if(!img.hasAttribute("alt"))warnings.push("Bild "+(i+1)+" hat keinen ALT-Text.");});
    parsed.querySelectorAll("a[href]").forEach(a=>{
      const href=a.getAttribute("href")||"";
      if(!href.trim())errors.push("Leerer Link an: "+(a.textContent.trim().slice(0,50)||"unbeschriftetem Link"));
      else if(href.startsWith("#")&&!parsed.getElementById(decodeURIComponent(href.slice(1))))warnings.push("Sprungziel fehlt: "+href);
      else if(/^javascript:/i.test(href))warnings.push("JavaScript-Link gefunden: "+href.slice(0,60));
    });
    if(!parsed.querySelector("title")?.textContent.trim())warnings.push("Seitentitel fehlt oder ist leer.");
    const cssSources=[];
    parsed.querySelectorAll("style").forEach((el,i)=>cssSources.push({name:"Inline-CSS "+(i+1),text:el.textContent||""}));
    for(const link of [...parsed.querySelectorAll('link[rel~="stylesheet"][href]')]){
      try{
        const url=new URL(link.getAttribute("href"),d.baseURI);
        if(url.origin!==location.origin){warnings.push("Externes Stylesheet nicht vollständig prüfbar: "+url.href);continue;}
        const response=await fetch(url.href,{credentials:"same-origin"});
        if(!response.ok)throw new Error("HTTP "+response.status);
        cssSources.push({name:url.pathname,text:await response.text()});
      }catch(err){errors.push("Stylesheet nicht ladbar: "+link.getAttribute("href")+" ("+err.message+")");}
    }
    let cssOK=0;
    for(const css of cssSources){
      try{const sheet=new CSSStyleSheet();sheet.replaceSync(css.text);cssOK++;}
      catch(err){errors.push("CSS-Fehler in "+css.name+": "+err.message);}
    }
    if(cssSources.length&&cssOK===cssSources.length)passed.push(cssOK+" CSS-Quelle(n) syntaktisch geprüft");
    else if(!cssSources.length)warnings.push("Keine CSS-Quelle gefunden.");
    const jsSources=[];
    parsed.querySelectorAll("script").forEach((el,i)=>{
      if(el.src){jsSources.push({name:el.src,src:el.src,module:el.type==="module"});}
      else if((el.textContent||"").trim())jsSources.push({name:"Inline-JavaScript "+(i+1),text:el.textContent,module:el.type==="module"});
    });
    let jsOK=0;
    for(const item of jsSources){
      try{
        let textSource=item.text||"";
        if(item.src){
          const url=new URL(item.src,d.baseURI);
          if(url.origin!==location.origin){warnings.push("JavaScript extern und nicht vollständig prüfbar: "+url.href);continue;}
          const response=await fetch(url.href,{credentials:"same-origin"});
          if(!response.ok)throw new Error("HTTP "+response.status);
          textSource=await response.text();
        }
        if(item.module){
          if(/(^|\\n)\\s*(import|export)\\s/m.test(textSource)){warnings.push("Modulskript nur teilweise geprüft (Import/Export): "+item.name);continue;}
        }
        // Kompilierung prüft Syntax, führt den Code aber nicht aus.
        new Function(textSource);
        jsOK++;
      }catch(err){errors.push("JavaScript-Fehler in "+item.name+": "+err.message);}
    }
    if(jsSources.length&&jsOK)passed.push(jsOK+" JavaScript-Quelle(n) auf Syntax geprüft");
    else if(!jsSources.length)passed.push("Keine JavaScript-Dateien eingebunden");
    if(d.querySelectorAll("script[src]").length!==parsed.querySelectorAll("script[src]").length)warnings.push("Die Vorschau enthält dynamisch eingefügte Skripte; diese können von der statischen Prüfung abweichen.");
    return {ok:errors.length===0,errors,warnings,passed,html};
  }
  checkButton.addEventListener("click",async()=>{
    checkButton.disabled=true;checkButton.textContent="Prüfung läuft …";
    status.textContent="Seite wird geprüft. JavaScript wird dabei nicht ausgeführt.";
    try{
      const result=await checkCurrentPage();
      lastSuccessfulCheck=result.ok?result.html:null;
      const lines=["PRÜFBERICHT: "+(result.ok?"BESTANDEN":"NICHT BESTANDEN"),"", "ERFOLGREICHE PRÜFUNGEN",...(result.passed.length?result.passed.map(x=>"✓ "+x):["– Keine"]), "", "FEHLER",...(result.errors.length?result.errors.map(x=>"✗ "+x):["Keine"]), "", "WARNUNGEN",...(result.warnings.length?result.warnings.map(x=>"! "+x):["Keine"]), "", "Hinweis: Die Prüfung ist eine technische Vorprüfung. Sie ersetzt keinen vollständigen Funktionstest im Browser und keine fachliche Codeprüfung."];
      alert(lines.join("\\n"));
      status.textContent=result.ok?"Seite-Prüfung bestanden. Veröffentlichung ist für diesen unveränderten Stand freigegeben.":"Seite-Prüfung nicht bestanden. GitHub-Veröffentlichung bleibt gesperrt.";
    }catch(err){lastSuccessfulCheck=null;status.textContent="Prüfung konnte nicht abgeschlossen werden: "+err.message;alert("Prüfung fehlgeschlagen: "+err.message);}
    finally{checkButton.disabled=false;checkButton.textContent="Seite prüfen";}
  });

  const pageButton = toolbar.querySelector("#pkElementPageButton");
  const selectBtn = toolbar.querySelector("#pkElementSelectButton");
  const codeBtn = toolbar.querySelector("#pkElementCodeButton");
  const directEditBtn = toolbar.querySelector("#pkElementDirectEditButton");
  const saveLocalBtn = toolbar.querySelector("#pkElementSaveLocalButton");
  const clearBtn = toolbar.querySelector("#pkElementClearButton");
  const status = toolbar.querySelector("#pkElementEditorStatus");

  const dialog = document.createElement("section");
  dialog.id = "pkElementCodeDialog";
  dialog.setAttribute("role","dialog");
  dialog.setAttribute("aria-modal","true");
  dialog.setAttribute("aria-label","Vollständiger Quellcode der ausgewählten Seite");
  dialog.innerHTML = `
    <header><strong>Code des ausgewählten Elements</strong><button type="button" id="pkElementCodeClose">Schließen</button></header>
    <nav>
      <label>Seite <select id="pkElementCodePage"></select></label>
      <button type="button" data-code-tab="html" aria-pressed="true">HTML</button>
      <button type="button" data-code-tab="css" aria-pressed="false">CSS</button>
      <button type="button" data-code-tab="js" aria-pressed="false">JavaScript</button><button type="button" id="pkElementHtmlEdit">HTML bearbeiten</button><button type="button" id="pkElementHtmlApply" style="display:none;background:#183448;color:white">Änderung in Vorschau übernehmen</button><button type="button" id="pkElementCssEdit">CSS bearbeiten</button><button type="button" id="pkElementCssApply" style="display:none">CSS übernehmen</button><button type="button" id="pkElementUndo" disabled>Rückgängig</button>
      <span class="pk-code-count" id="pkElementCodeCount"></span>
    </nav>
    <div class="pk-code-body">
      <div class="pk-code-note" id="pkElementCodeNote"></div>
      <pre id="pkElementCodePreview"><code id="pkElementCodeOutput"></code></pre><textarea id="pkElementHtmlEditor" spellcheck="false" aria-label="HTML-Code bearbeiten" style="display:none;width:100%;height:100%;min-height:0;resize:none;box-sizing:border-box;padding:16px;background:#142534;color:#a9d8ff;border:0;font:13px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre;tab-size:2;"></textarea>
    </div>`;
  document.body.appendChild(dialog);

  // Fenster am Kopfbereich verschieben; die rechte untere Ecke bleibt zum Ändern der Größe nutzbar.
  const dragHandle=dialog.querySelector("header");
  let dragState=null;
  dragHandle.addEventListener("pointerdown",e=>{
    if(e.target.closest("button"))return;
    const rect=dialog.getBoundingClientRect();
    dragState={x:e.clientX,y:e.clientY,left:rect.left,top:rect.top};
    dragHandle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  dragHandle.addEventListener("pointermove",e=>{
    if(!dragState)return;
    const left=Math.max(0,Math.min(window.innerWidth-dialog.offsetWidth,dragState.left+e.clientX-dragState.x));
    const top=Math.max(0,Math.min(window.innerHeight-60,dragState.top+e.clientY-dragState.y));
    dialog.style.left=left+"px";
    dialog.style.top=top+"px";
  });
  const stopDrag=()=>{dragState=null;};
  dragHandle.addEventListener("pointerup",stopDrag);
  dragHandle.addEventListener("pointercancel",stopDrag);

  const output = dialog.querySelector("#pkElementCodeOutput");
  const htmlEditor=dialog.querySelector("#pkElementHtmlEditor");
  const htmlEditButton=dialog.querySelector("#pkElementHtmlEdit");
  const htmlApplyButton=dialog.querySelector("#pkElementHtmlApply");
  let htmlEditing=false;
  let htmlMarkPreview=null;
  function showHtmlSelectionMarker(){
    if(!htmlMarkPreview){
      htmlMarkPreview=document.createElement("div");
      htmlMarkPreview.id="pkElementHtmlSelectionMarker";
      htmlMarkPreview.style.cssText="display:block;max-height:180px;overflow:auto;white-space:pre-wrap;box-sizing:border-box;margin:0 0 8px;padding:12px 14px;background:#20384a;color:#c9e6fa;border:2px solid #d5ad42;border-radius:6px;font:12px/1.5 ui-monospace,monospace";
      const heading=document.createElement("div");
      heading.textContent="AUSGEWÄHLTER HTML-BEREICH – blau markiert";
      heading.style.cssText="font:600 12px Arial,sans-serif;color:#f4d36d;margin-bottom:8px";
      htmlMarkPreview.appendChild(heading);
      const codeView=document.createElement("div");
      codeView.id="pkElementHtmlSelectionCode";
      htmlMarkPreview.appendChild(codeView);
      const codeBody=dialog.querySelector(".pk-code-body");
      if(codeBody)codeBody.insertBefore(htmlMarkPreview,codeBody.firstChild);
      else htmlEditor.parentNode.insertBefore(htmlMarkPreview,htmlEditor);
    }
    const codeView=htmlMarkPreview.querySelector("#pkElementHtmlSelectionCode");
    codeView.innerHTML=highlightedHtml();
    htmlMarkPreview.style.display="block";
    htmlMarkPreview.scrollTop=0;
  }

  const cssEditButton=dialog.querySelector("#pkElementCssEdit");
  const cssApplyButton=dialog.querySelector("#pkElementCssApply");
  const undoButton=dialog.querySelector("#pkElementUndo");
  const toolbarUndoButton=toolbar.querySelector("#pkElementUndoToolbar");
  let cssEditor=null, undoStack=[], redoStack=[];
  function publishHistoryState(){const detail={available:undoStack.length>0,redoAvailable:redoStack.length>0};undoButton.disabled=!detail.available;toolbarUndoButton.disabled=!detail.available;document.dispatchEvent(new CustomEvent("pk-studio-undo-state",{detail}));}
  function pushUndo(){const snapshot=serializePreview();if(snapshot){undoStack.push(snapshot);redoStack=[];publishHistoryState();}}
  document.addEventListener("pk-studio-capture-undo",pushUndo);
  publishHistoryState();
  function restoreHistorySnapshot(snapshot,message){const d=getDoc();if(!d||!snapshot)return false;d.open();d.write(snapshot);d.close();publishHistoryState();status.textContent=message+" Nur lokale Vorschau.";scheduleLocalSave();return true;}
  function undoPreview(){const previous=undoStack.pop();if(!previous)return;const current=serializePreview();if(current)redoStack.push(current);restoreHistorySnapshot(previous,"Änderung rückgängig gemacht.");}
  function redoPreview(){const next=redoStack.pop();if(!next)return;const current=serializePreview();if(current)undoStack.push(current);restoreHistorySnapshot(next,"Änderung wiederhergestellt.");}
  document.addEventListener("pk-studio-redo",redoPreview);
  const note = dialog.querySelector("#pkElementCodeNote");
  const pageChoice = dialog.querySelector("#pkElementCodePage");
  let code = {html:"",css:"",js:"",selectionStart:-1,selectionEnd:-1};
  let codeCounts = {html:0,css:0,js:0};
  let selectedText = "";

  function draftKey(){
    const project=document.getElementById("studioDraftProject")?.value||"partnerkontor";
    const page=pageSelect.value||"";
    return LOCAL_DRAFT_PREFIX+project+":"+page;
  }
  function serializePreview(){
    const d=getDoc();
    if(!d)return "";
    const doctype=d.doctype?"<!DOCTYPE "+d.doctype.name+">\\n":"";
    return doctype+d.documentElement.outerHTML;
  }
  function saveLocalDraft(message="Lokal gespeichert"){
    const html=serializePreview();
    if(!html){status.textContent="Vorschau nicht verfügbar; lokal nicht gespeichert.";return false;}
    try{
      const payload={project:document.getElementById("studioDraftProject")?.value||"partnerkontor",page:pageSelect.value||"",html,savedAt:new Date().toISOString()};
      localStorage.setItem(draftKey(),JSON.stringify(payload));
      status.textContent=message+" – nur auf diesem Gerät. GitHub blieb unverändert.";
      return true;
    }catch(err){
      status.textContent="Lokales Speichern fehlgeschlagen (Speicherplatz oder Browserberechtigung): "+err.message;
      return false;
    }
  }
  function restoreLocalDraft(){
    let payload;
    try{payload=JSON.parse(localStorage.getItem(draftKey())||"null");}catch(_){return;}
    if(!payload||!payload.html)return;
    const d=getDoc();
    if(!d)return;
    const current=serializePreview();
    if(current===payload.html)return;
    if(!confirm("Für diese Seite wurde ein lokaler Entwurf vom "+new Date(payload.savedAt).toLocaleString("de-DE")+" gefunden. Möchtest du ihn in die Vorschau laden?"))return;
    d.open();d.write(payload.html);d.close();
    status.textContent="Lokaler Entwurf geladen. GitHub wurde nicht verändert.";
  }
  function scheduleLocalSave(){
    clearTimeout(draftTimer);
    draftTimer=setTimeout(()=>saveLocalDraft("Änderung automatisch lokal gespeichert"),700);
  }
  function getDoc(){try{return frame.contentDocument;}catch(_){return null;}}
  function removeHighlight(){
    selectedText="";
    if(selectedElement?.isConnected){
      selectedElement.style.removeProperty("outline");
      selectedElement.style.removeProperty("outline-offset");
      selectedElement.removeAttribute("data-pk-editor-selected");
    }
    selectedElement=null;codeBtn.disabled=true;clearBtn.disabled=true;directEditBtn.disabled=true;
    status.textContent="Noch kein Element ausgewählt.";
  }
  document.addEventListener("pk-studio-select-section",e=>{
    const d=getDoc();if(!d)return;
    const selectors={
      header:["header","#header",".site-header",".pk-header"],
      footer:["footer","#footer",".site-footer",".pk-footer"],
      nav:["nav","#navigation","#navbar",".main-navigation",".pk-navigation"],
      main:["main","#main",".main-content","#content",".content"]
    };
    const key=e.detail?.section, candidates=selectors[key]||[];
    const found=candidates.map(s=>{try{return d.querySelector(s);}catch(_){return null;}}).find(Boolean);
    if(found){chooseElement(found);status.textContent="Seitenbereich ausgewählt: "+key;}
    else status.textContent="Der Bereich „"+key+"“ wurde auf dieser Seite nicht eindeutig gefunden.";
  });
  function chooseElement(el){
    if(!el || el.nodeType!==1)return;
    if(selectedElement && selectedElement!==el){
      selectedElement.style.removeProperty("outline");
      selectedElement.style.removeProperty("outline-offset");
      selectedElement.removeAttribute("data-pk-editor-selected");
    }
    selectedElement=el;
    directEditBtn.disabled=false;
    el.setAttribute("data-pk-editor-selected","true");
    el.style.setProperty("outline","3px solid #e0a629","important");
    el.style.setProperty("outline-offset","2px","important");
    codeBtn.disabled=false;clearBtn.disabled=false;
    status.textContent="Markiert: <"+el.tagName.toLowerCase()+">"+(el.id?" #"+el.id:"");
    // Der visuelle Editor liest nach jeder Auswahl die Ist-Werte des Elements neu ein.
    try{window.parent.document.dispatchEvent(new CustomEvent("pk-studio-element-selected"));}catch(_){}
    // Auswahl aktualisiert den Quelltext nur, wenn das Codefenster bereits geöffnet ist.
    // Beim Anklicken eines Elements bleibt die Vorschau frei; Öffnen erfolgt bewusst über „Code anzeigen“.
    if(dialog.classList.contains("open")) refreshOpenCode();
  }
  function onPreviewClick(e){
    if(!selecting)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    chooseElement(e.target);
  }
  function onPreviewInput(){
    if(!directEditing)return;
    selectedText="";
    status.textContent="Direkte Änderung vorgenommen. Lokales Speichern läuft …";
    scheduleLocalSave();
    if(dialog.classList.contains("open"))refreshOpenCode();
  }
  function stopDirectEditing(){
    if(!directEditing)return;
    if(selectedElement?.isConnected)selectedElement.contentEditable="false";
    directEditing=false;
    directEditBtn.setAttribute("aria-pressed","false");
    directEditBtn.textContent="Direkt bearbeiten";
    status.textContent="Direkte Bearbeitung beendet. Die Änderung wird lokal gesichert.";
    saveLocalDraft("Bearbeitung lokal gespeichert");
    if(selectedElement && dialog.classList.contains("open"))refreshOpenCode();
  }
  function onPreviewMouseUp(){
    // Text darf auch nach der Elementauswahl markiert werden.
    // Die Wortauswahl ist unabhängig vom Ein-/Ausschalten des Element-Markiermodus.
    const d=getDoc(),sel=d?.getSelection?.();
    const picked=sel?.toString()?.trim();
    if(!picked || !selectedElement || !selectedElement.contains(sel.anchorNode))return;
    selectedText=picked;
    status.textContent="Text markiert: „"+picked+"“. Das Wort wird im HTML-Code gelb hervorgehoben.";
    if(dialog.classList.contains("open")&&dialog.querySelector('[data-code-tab][aria-pressed="true"]')?.dataset.codeTab==="html")showTab("html");
  }
  function attach(){
    const d=getDoc();
    if(!d){status.textContent="Vorschau nicht zugänglich. Prüfe, ob die Seite auf derselben Domain liegt.";return;}
    if(activeDocument===d)return;
    detach();activeDocument=d;
    d.addEventListener("click",onPreviewClick,true);
    d.addEventListener("mouseup",onPreviewMouseUp,true);
    d.addEventListener("input",onPreviewInput,true);
    d.addEventListener("submit",blockAction,true);
    d.addEventListener("keydown",blockKeyboard,true);
  }
  function blockAction(e){if(selecting){e.preventDefault();e.stopImmediatePropagation();}}
  function blockKeyboard(e){if(selecting&&(e.key==="Enter"||e.key===" ")){e.preventDefault();e.stopImmediatePropagation();}}
  function detach(){
    if(activeDocument){
      activeDocument.removeEventListener("click",onPreviewClick,true);
      activeDocument.removeEventListener("mouseup",onPreviewMouseUp,true);
      activeDocument.removeEventListener("input",onPreviewInput,true);
      activeDocument.removeEventListener("submit",blockAction,true);
      activeDocument.removeEventListener("keydown",blockKeyboard,true);
    }
    activeDocument=null;
  }
  function escapeCodeHtml(value){
    return String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function buildPageHtml(){
    const d=getDoc();
    if(!d || !selectedElement) return {raw:d?.documentElement?.outerHTML||"",start:-1,end:-1};
    const path=[];
    let node=selectedElement;
    while(node && node!==d.documentElement){
      const parent=node.parentNode;
      if(!parent)break;
      path.unshift(Array.prototype.indexOf.call(parent.childNodes,node));
      node=parent;
    }
    const cloneRoot=d.documentElement.cloneNode(true);
    let cloneNode=cloneRoot;
    for(const index of path)cloneNode=cloneNode?.childNodes?.[index];
    if(!cloneNode || cloneNode.nodeType!==1)return {raw:d.documentElement.outerHTML,start:-1,end:-1};
    const markerName="data-pk-code-focus";
    cloneNode.setAttribute(markerName,"pk-focus-marker");
    const doctype=d.doctype ? "<!DOCTYPE "+d.doctype.name+">\n" : "";
    const markedHtml=cloneRoot.outerHTML;
    const markerText=' '+markerName+'="pk-focus-marker"';
    const markerAt=markedHtml.indexOf(markerText);
    if(markerAt<0)return {raw:doctype+markedHtml,start:-1,end:-1};
    // Den Start direkt aus dem Marker im tatsächlich ausgewählten Klon bestimmen.
    // So wird nicht versehentlich ein vorheriges, identisches Element getroffen.
    const elementStart=markedHtml.lastIndexOf("<",markerAt);
    const elementWithMarker=cloneNode.outerHTML;
    const cleanElement=elementWithMarker.replace(markerText,"");
    const cleanHtml=markedHtml.slice(0,markerAt)+markedHtml.slice(markerAt+markerText.length);
    return {raw:doctype+cleanHtml,start:doctype.length+elementStart,end:doctype.length+elementStart+cleanElement.length};
  }
  function highlightedHtml(){
    const raw=code.html||"";
    const a=code.selectionStart, b=code.selectionEnd;
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<=a||b>raw.length) return escapeCodeHtml(raw);
    const wordAt=selectedText ? raw.indexOf(selectedText,a) : -1;
    const wordEnd=wordAt>=a && wordAt<b ? wordAt+selectedText.length : -1;
    let result=escapeCodeHtml(raw.slice(0,a));
    if(wordEnd>a){
      result+='<span class="pk-code-selected">'+escapeCodeHtml(raw.slice(a,wordAt))+
        '<span class="pk-code-word">'+escapeCodeHtml(raw.slice(wordAt,wordEnd))+'</span>'+
        escapeCodeHtml(raw.slice(wordEnd,b))+'</span>';
    }else{
      result+='<span class="pk-code-selected">'+escapeCodeHtml(raw.slice(a,b))+'</span>';
    }
    return result+escapeCodeHtml(raw.slice(b));
  }
  function highlightJavaScriptReferences(raw,el){
    if(!el)return escapeCodeHtml(raw);
    const id=el.id||"", classes=[...el.classList].filter(Boolean), tag=el.tagName.toLowerCase();
    const esc=s=>s.replace(/[.*+?^{}()|[\]\\$]/g,"\\$&");
    const quote=s=>"(?:['\\\"])"+esc(s)+"(?:['\\\"])";
    const selectors=[];
    if(id)selectors.push("#"+id);
    classes.forEach(c=>selectors.push("."+c));
    const calls=[];
    if(id)calls.push("getElementById\\s*\\(\\s*"+quote(id)+"\\s*\\)");
    selectors.forEach(selector=>calls.push("querySelector(?:All)?\\s*\\(\\s*"+quote(selector)+"\\s*\\)"));
    const selectorLinePattern=calls.length?new RegExp("(?:\\b"+calls.join("|\\b")+")"):null;
    const lines=raw.split("\n"), bindVars=new Set(), marked=new Set();
    lines.forEach((line,i)=>{
      if(selectorLinePattern&&selectorLinePattern.test(line)){
        marked.add(i);
        const lhs=line.match(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/);
        if(lhs)bindVars.add(lhs[1]);
      }
      if(id&&new RegExp("\\b"+esc(id)+"\\b").test(line)&&/getElementById|querySelector|setAttribute|textContent|innerHTML|innerText|classList|\\.style\\b/.test(line))marked.add(i);
      if(classes.some(c=>line.includes(c))&&/querySelector|classList|className|setAttribute/.test(line))marked.add(i);
    });
    if(bindVars.size){
      const vars=[...bindVars].map(esc);
      const mutation=new RegExp("\\b(?:"+vars.join("|")+")\\s*(?:\\.\\s*(?:textContent|innerHTML|innerText|outerHTML|className|classList|style|hidden|value|src|href|setAttribute|removeAttribute|append|appendChild|replaceChildren|insertAdjacentHTML)\\b|\\s*\\[)");
      lines.forEach((line,i)=>{if(mutation.test(line))marked.add(i);});
    }
    if(!marked.size){
      const tagPattern=new RegExp("(?:createElement\\s*\\(\\s*['\\\"]"+tag+"['\\\"]\\s*\\)|querySelector(?:All)?\\s*\\(\\s*['\\\"]"+tag+"(?:[.#\\[][^'\\\"]*)?['\\\"]\\s*\\))");
      lines.forEach((line,i)=>{if(tagPattern.test(line))marked.add(i);});
    }
    if(!marked.size)return escapeCodeHtml(raw);
    return lines.map((line,i)=>marked.has(i)?'<span class="pk-code-selected">'+escapeCodeHtml(line)+'</span>':escapeCodeHtml(line)).join("\n");
  }
  function highlightCodeText(tab){
    const raw=code[tab]||"", el=selectedElement;
    if(tab==="js")return highlightJavaScriptReferences(raw,el);
    if(tab==="css"){
      const lines=raw.split("\n");
      let inRule=false, out=[];
      for(const line of lines){
        const trimmed=line.trim();
        if(trimmed.startsWith("/*")){out.push(escapeCodeHtml(line));continue;}
        if(trimmed.includes("{"))inRule=true;
        const isRule=inRule && trimmed.length>0;
        out.push(isRule?'<span class="pk-code-selected">'+escapeCodeHtml(line)+'</span>':escapeCodeHtml(line));
        if(trimmed.includes("}"))inRule=false;
      }
      return out.join("\n");
    }
    return escapeCodeHtml(raw);
  }
  function scrollToCodeMark(){
    requestAnimationFrame(()=>{
      const pre=output.closest("pre");
      const mark=output.querySelector(".pk-code-selected, .pk-code-word");
      if(mark)mark.scrollIntoView({block:"center",inline:"center",behavior:"auto"});
      else if(pre)pre.scrollTop=0;
    });
  }
  function showTab(tab){
    if(tab==="html"){
      if(!htmlEditing) output.innerHTML=highlightedHtml();
      // Die markierte HTML-Stelle automatisch in das sichtbare Codefenster holen.
      requestAnimationFrame(()=>{
        const pre=output.closest("pre");
        const selected=output.querySelector(".pk-code-selected");
        if(!pre||!selected)return;
        // Native Browser-Scrollfunktion scrollt den markierten Code auch horizontal
        // und vertikal in den tatsächlich sichtbaren Bereich des Codefensters.
        selected.scrollIntoView({block:"center",inline:"center",behavior:"auto"});
      });
    }else {
      htmlEditing=false;
      htmlEditor.style.display="none";
      dialog.querySelector("#pkElementCodePreview").style.display="block";
      htmlEditButton.style.display="none";
      htmlApplyButton.style.display="none";
      if(cssEditor)cssEditor.style.display="none";
      cssEditButton.style.display=tab==="css"?"inline-block":"none";
      cssApplyButton.style.display="none";

      output.innerHTML=highlightCodeText(tab);
      scrollToCodeMark();
    }
    dialog.querySelectorAll("[data-code-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.codeTab===tab)));
    dialog.querySelector("#pkElementCodeCount").textContent=(codeCounts[tab]||0)+" Zeichen";
    if(tab==="html") htmlEditButton.style.display="inline-block";
    note.textContent=tab==="html"?"HTML-Code der Vorschauseite. Element blau, markiertes Wort gelb. Über HTML bearbeiten kannst du den Code ändern; die Übernahme betrifft nur die lokale Vorschau.":tab==="css"?"CSS-Quellregeln für das ausgewählte Element. Selektoren und Treffer sind gelb markiert; berechnete Browser-Endwerte werden nicht angezeigt.":"JavaScript: erkennbare Verweise auf ID, Klassen und Elementtyp sind blau markiert. Die Zuordnung zu einem einzelnen Element ist nicht immer eindeutig.";
  }
  async function refreshOpenCode(){
    if(!selectedElement)return;
    const currentTab=dialog.querySelector('[data-code-tab][aria-pressed="true"]')?.dataset.codeTab||"html";
    await openCode(currentTab);
  }
  async function openCode(tabToShow="html"){
    if(!selectedElement)return;
    const d=getDoc();
    const pageHtml=buildPageHtml();
    code.html=pageHtml.raw;
    code.selectionStart=pageHtml.start;
    code.selectionEnd=pageHtml.end;
    const cssParts=[];
    const inaccessible=[];
    if(d){
      const chain=[];let node=selectedElement;
      while(node&&node.nodeType===1){chain.unshift(node);node=node.parentElement;}
      const label=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+[...el.classList].map(x=>'.'+x).join('');
      chain.forEach((el,depth)=>{
        const inline=el.getAttribute('style');
        if(inline)cssParts.push('/* Inline-CSS an '+label(el)+' */\n'+label(el)+' { '+inline+' }');
      });
      [...d.styleSheets].forEach((sheet,index)=>{
        let rules;try{rules=sheet.cssRules;}catch(_){inaccessible.push(sheet.href||('Stylesheet '+(index+1)));return;}
        const walk=(list,context='')=>[...list].forEach(rule=>{
          if(rule.cssRules){walk(rule.cssRules,context+rule.conditionText+' { … }\n');return;}
          if(!rule.selectorText)return;
          const matched=[];
          chain.forEach((el,depth)=>{try{if(el.matches(rule.selectorText))matched.push(label(el)+(depth===chain.length-1?' [ausgewählt]':' [übergeordnet]'));}catch(_){}});
          if(matched.length)cssParts.push('/* '+(sheet.href||'Inline-Stylesheet')+'\n   Treffer: '+matched.join(', ')+' */\n'+context+rule.cssText);
        });
        if(rules)walk(rules);
      });

    }
    code.css=cssParts.length?cssParts.join('\n\n'):'Keine passende CSS-Regel für das ausgewählte Element gefunden.';
    if(inaccessible.length)code.css+='\n\n/* Nicht lesbare Stylesheets (Browser-Sicherheitsgrenze):\n'+inaccessible.join('\n')+'\n*/';
    code.js='JavaScript-Dateien werden geladen …';
    pageChoice.replaceChildren();
    [...pageSelect.options].forEach(o=>{const n=document.createElement('option');n.value=o.value;n.textContent=o.textContent;n.selected=o.value===pageSelect.value;pageChoice.append(n);});
    codeCounts.html=code.html.length;codeCounts.css=code.css.length;codeCounts.js=0;
    showTab(tabToShow);dialog.classList.add('open');
    const scripts=d?[...d.querySelectorAll('script')]:[];
    const blocks=[];
    for(let i=0;i<scripts.length;i++){
      const script=scripts[i],src=script.getAttribute('src');
      if(!src){const body=script.textContent.trim();if(body)blocks.push('/* Inline-Skript '+(i+1)+' */\n'+body);continue;}
      const absolute=new URL(src,d.baseURI).href;
      try{const response=await d.defaultView.fetch(absolute,{credentials:'same-origin'});if(!response.ok)throw new Error('HTTP '+response.status);blocks.push('/* Datei: '+absolute+' */\n'+await response.text());}
      catch(err){blocks.push('/* Datei nicht lesbar: '+absolute+' – '+err.message+' */');}
    }
    code.js=blocks.length?blocks.join('\n\n/* ---------------------------------------- */\n\n'):'Auf dieser Seite wurden keine eingebundenen JavaScript-Skripte gefunden.';
    codeCounts.js=code.js.length;
    if(dialog.classList.contains('open')&&dialog.querySelector('[data-code-tab][aria-pressed="true"]')?.dataset.codeTab==='js')showTab('js');
  }


  cssEditButton.addEventListener("click",()=>{
    if(!cssEditor){cssEditor=document.createElement("textarea");cssEditor.spellcheck=false;cssEditor.style.cssText="display:none;width:100%;height:100%;min-height:320px;box-sizing:border-box;padding:16px;background:#142534;color:#a9d8ff;border:0;font:13px/1.55 monospace;white-space:pre";dialog.querySelector(".pk-code-body").append(cssEditor);}
    cssEditor.value=code.css;cssEditor.style.display="block";cssEditor.focus();dialog.querySelector("#pkElementCodePreview").style.display="none";cssEditButton.style.display="none";cssApplyButton.style.display="inline-block";note.textContent="Schreibschutz ist aufgehoben. Du kannst CSS-Eigenschaften direkt ändern, zum Beispiel 3px in 1px. Mit „CSS übernehmen“ wird die Änderung nur lokal in der Vorschau aktiv.";
  });
  cssApplyButton.addEventListener("click",()=>{
    const d=getDoc();if(!d)return;
    try{const parsed=new CSSStyleSheet();parsed.replaceSync(cssEditor.value);pushUndo();let style=d.getElementById("pk-studio-user-css");if(!style){style=d.createElement("style");style.id="pk-studio-user-css";d.head.append(style);}style.textContent=cssEditor.value;code.css=cssEditor.value;codeCounts.css=code.css.length;cssEditor.style.display="none";dialog.querySelector("#pkElementCodePreview").style.display="block";cssApplyButton.style.display="none";cssEditButton.style.display="inline-block";output.textContent=code.css;status.textContent="CSS lokal übernommen. GitHub unverändert.";note.textContent="CSS ist in der lokalen Vorschau aktiv. Du kannst beliebig oft Änderungen übernehmen und rückgängig machen.";scheduleLocalSave();}
    catch(err){note.textContent="CSS-Fehler: "+err.message+" – Änderung wurde nicht übernommen.";}
  });
  undoButton.addEventListener("click",undoPreview);
  toolbarUndoButton.addEventListener("click",undoPreview);
  htmlEditButton.addEventListener("click",()=>{
    if(!dialog.classList.contains("open"))return;
    htmlEditing=true;
    htmlEditor.value=code.html;
    dialog.querySelector("#pkElementCodePreview").style.display="none";
    htmlEditor.style.display="block";
    showHtmlSelectionMarker();
    htmlEditButton.style.display="none";
    htmlApplyButton.style.display="inline-block";
    note.textContent="Bearbeitungsmodus: Der ausgewählte HTML-Bereich ist oberhalb blau markiert. Der Cursor springt an dessen Anfang; die Vorschau-Markierung zeigt den gesamten Bereich.";
    htmlEditor.style.display="block";
    const jumpToSelectedHtml=()=>{
      const start=code.selectionStart,end=code.selectionEnd;
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>htmlEditor.value.length){
        note.textContent="Kein genauer Elementbereich gefunden. Bitte zuerst ein Element in der Vorschau markieren und dann HTML bearbeiten.";
        return;
      }
      // Eine große Textauswahl scrollt in manchen Browsern bis zu ihrem Ende.
      // Deshalb nur den Cursor an den Anfang setzen; die blaue Bereichsmarkierung
      // bleibt im separaten HTML-Markierungsfeld vollständig sichtbar.
      htmlEditor.focus({preventScroll:true});
      htmlEditor.setSelectionRange(start,start);
      const before=htmlEditor.value.slice(0,start);
      const line=(before.match(/\n/g)||[]).length;
      const cs=getComputedStyle(htmlEditor);
      const lineHeight=parseFloat(cs.lineHeight)||20;
      const paddingTop=parseFloat(cs.paddingTop)||0;
      htmlEditor.scrollTop=Math.max(0,line*lineHeight+paddingTop-htmlEditor.clientHeight/3);
      if(htmlMarkPreview)htmlMarkPreview.scrollTop=0;
    };
    requestAnimationFrame(jumpToSelectedHtml);
  });
  htmlApplyButton.addEventListener("click",()=>{
    const d=getDoc();
    if(!d){status.textContent="Vorschau nicht verfügbar.";return;}
    const nextHtml=htmlEditor.value;
    try{
      const parsed=new DOMParser().parseFromString(nextHtml,"text/html");
      if(!parsed.documentElement||!parsed.body)throw new Error("Ungültiges HTML-Dokument");
      pushUndo();
      d.open();d.write(nextHtml);d.close();
      selectedElement=null;selectedText="";htmlEditing=false;
      code.html=nextHtml;code.selectionStart=-1;code.selectionEnd=-1;
      htmlEditor.style.display="none";
      dialog.querySelector("#pkElementCodePreview").style.display="block";
      htmlEditButton.style.display="inline-block";htmlApplyButton.style.display="none";
      output.textContent=nextHtml;
      note.textContent="HTML wurde in die lokale Vorschau übernommen. GitHub wurde nicht verändert.";
      status.textContent="HTML-Änderung in der lokalen Vorschau übernommen.";
      selecting=false;detach();selectBtn.setAttribute("aria-pressed","false");
      selectBtn.textContent="Element markieren";codeBtn.disabled=true;clearBtn.disabled=true;
    }catch(err){note.textContent="HTML konnte nicht übernommen werden: "+err.message;}
  });
  pageButton.addEventListener("click",()=>{
    document.getElementById("websiteStudioPageChoices")?.scrollIntoView({behavior:"smooth",block:"center"});
    pageSelect.focus();
    status.textContent="Wähle die gewünschte Seite im Auswahlfeld direkt darunter.";
  });
  const selectInEditorBtn=toolbar.querySelector("#pkElementSelectInEditorButton");
  function syncSelectButtons(){
    const label=selecting?"Markierung beenden":"Element markieren";
    selectBtn.setAttribute("aria-pressed",String(selecting));
    selectBtn.textContent=label;
    selectInEditorBtn.setAttribute("aria-pressed",String(selecting));
    selectInEditorBtn.textContent=selecting?"Markierung beenden":"Element markieren";
  }
  selectInEditorBtn.addEventListener("click",()=>selectBtn.click());
  selectBtn.addEventListener("click",()=>{
    selecting=!selecting;syncSelectButtons();
    selectBtn.textContent=selecting?"Markierung beenden":"Element markieren";
    if(selecting){attach();status.textContent="Auswahl aktiv: Element in der Vorschau anklicken.";}
    else{detach();status.textContent=selectedElement?"Element bleibt markiert.":"Auswahlmodus beendet.";}
  });
  codeBtn.addEventListener("click",openCode);
  clearBtn.addEventListener("click",()=>{stopDirectEditing();removeHighlight();});
  saveLocalBtn.addEventListener("click",()=>saveLocalDraft());
  const releaseBtn=toolbar.querySelector("#pkElementReleaseButton");
  releaseBtn.addEventListener("click",async()=>{
    if(directEditing)stopDirectEditing();
    const project=document.getElementById("studioDraftProject")?.value||"partnerkontor";
    const path=pageSelect.value||"";
    if(project!=="partnerkontor"){status.textContent="GitHub-Freigabe ist derzeit nur für PARTNERKONTOR freigeschaltet.";return;}
    if(path.toLowerCase()==="customer.html"){status.textContent="customer.html ist ausdrücklich geschützt und kann nicht veröffentlicht werden.";return;}
    if(!/^[A-Za-z0-9._/-]+\\.(html|css|js)$/i.test(path)||path.includes("..")||path.startsWith("/")){status.textContent="Ungültiger oder nicht freigegebener Dateipfad.";return;}
    let html="";
    try{
      const saved=JSON.parse(localStorage.getItem(draftKey())||"null");
      html=saved?.html||serializePreview();
    }catch(_){html=serializePreview();}
    if(!html){status.textContent="Kein lokaler Seiteninhalt vorhanden.";return;}
    if(lastSuccessfulCheck!==html){status.textContent="Vor der GitHub-Veröffentlichung muss genau dieser Seitenstand erfolgreich über „Seite prüfen“ geprüft werden.";alert("Bitte zuerst „Seite prüfen“ ausführen. Nach jeder Änderung ist eine erneute Prüfung erforderlich.");return;}
    const confirmed=confirm("GitHub-Veröffentlichung bestätigen?\\n\\nRepository: Thilo1908/partnerkontor\\nDatei: "+path+"\\n\\nDie lokale Vorschau wird auf dem Hauptbranch veröffentlicht. customer.html bleibt gesperrt.");
    if(!confirmed)return;
    const second=prompt("Zur endgültigen Freigabe bitte GITHUB FREIGEBEN eingeben:");
    if(second!=="GITHUB FREIGEBEN"){status.textContent="Veröffentlichung abgebrochen.";return;}
    releaseBtn.disabled=true;releaseBtn.textContent="Wird veröffentlicht …";
    try{
      if(!window.__pkUnifiedSupabase?.functions?.invoke)throw new Error("Supabase-Verbindung ist in diesem Bereich nicht verfügbar.");
      const {data,error}=await window.__pkUnifiedSupabase.functions.invoke("github-release",{body:{path,content:html,confirm:true,checkPassed:true}});
      if(error)throw error;
      if(!data?.success)throw new Error(data?.error||"GitHub hat die Veröffentlichung nicht bestätigt.");
      status.textContent="Erfolgreich zu GitHub veröffentlicht: "+data.path+(data.mediaUsageSynced?" Medienverwendung automatisch aktualisiert.":data.mediaUsageWarning?" Achtung: Medienverwendung konnte nicht aktualisiert werden: "+data.mediaUsageWarning:"");
      alert("Veröffentlichung erfolgreich.\\nDatei: "+data.path+"\\nGitHub-Commit: "+(data.commit||"erstellt")+(data.mediaUsageSynced?"\\n\\nSeitenverwendung der Medien wurde automatisch aktualisiert.":data.mediaUsageWarning?"\\n\\nWARNUNG: Medienverwendung konnte nicht aktualisiert werden: "+data.mediaUsageWarning:""));
    }catch(err){
      status.textContent="Veröffentlichung fehlgeschlagen: "+(err?.message||"Unbekannter Fehler");
      alert("GitHub-Veröffentlichung fehlgeschlagen: "+(err?.message||"Unbekannter Fehler"));
    }finally{releaseBtn.disabled=false;releaseBtn.textContent="Freigabe / zu GitHub";}
  });
  directEditBtn.addEventListener("click",()=>{
    if(!selectedElement?.isConnected)return;
    if(directEditing){stopDirectEditing();return;}
    const blocked=["SCRIPT","STYLE","LINK","META","INPUT","TEXTAREA","SELECT","OPTION","BUTTON","IFRAME","SVG"];
    if(blocked.includes(selectedElement.tagName)){
      status.textContent="Dieses Element ist nicht für die direkte Textbearbeitung vorgesehen. Bitte einen Text oder Inhaltsbereich markieren.";
      return;
    }
    selecting=false;detach();
    selectBtn.setAttribute("aria-pressed","false");
    selectBtn.textContent="Element markieren";
    pushUndo();
    selectedElement.contentEditable="true";
    selectedElement.spellcheck=true;
    directEditing=true;
    directEditBtn.setAttribute("aria-pressed","true");
    directEditBtn.textContent="Bearbeitung beenden";
    status.textContent="Direktbearbeitung aktiv: Text links in der Vorschau anklicken und ändern.";
    selectedElement.focus();
  });

  dialog.querySelector("#pkElementCodeClose").addEventListener("click",()=>dialog.classList.remove("open"));
  dialog.querySelectorAll("[data-code-tab]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.codeTab)));
  pageChoice.addEventListener("change",()=>{
    pageSelect.value=pageChoice.value;removeHighlight();selecting=false;
    selectBtn.setAttribute("aria-pressed","false");selectBtn.textContent="Element markieren";
    detach();document.getElementById("websiteStudioPreview")?.click();
  });
  frame.addEventListener("load",()=>{stopDirectEditing();detach();removeHighlight();restoreLocalDraft();if(selecting)attach();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")dialog.classList.remove("open");});
})();