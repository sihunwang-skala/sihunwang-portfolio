/* The preview and download always use the same language-specific PDF.
 * PDF.js is lazy-loaded only when the resume approaches the viewport.
 */
(() => {
  const viewer = document.querySelector("[data-resume-viewer]");
  if (!viewer) return;
  const links = document.querySelectorAll(".v2-resume-link[download], .header-resume-link, .side-resume-link");
  const root = document.documentElement;
  // Desktop PDF-only zoom: keep normal wheel scrolling and native mobile pinch.
  const desktopZoom = window.matchMedia("(min-width:821px) and (any-pointer:fine)");
  let zoom = 1, gestureScale = null, drag = null;
  const pages = () => Array.from(viewer.querySelectorAll(".resume-document-page"));
  function layoutZoom() {
    const active = desktopZoom.matches && zoom > 1.001;
    viewer.classList.toggle("resume-zoomed", active);
    if (active) {
      viewer.style.setProperty("--resume-page-width", Math.min(816, viewer.clientWidth) * zoom + "px");
    } else {
      viewer.style.removeProperty("--resume-page-width");
      viewer.scrollLeft = 0;
    }
  }
  function pageAt(x,y) {
    return pages().find(p => { const r=p.getBoundingClientRect(); return y>=r.top && y<=r.bottom && x>=r.left && x<=r.right; })
      || pages().find(p => { const r=p.getBoundingClientRect(); return y>=r.top && y<=r.bottom; }) || pages()[0];
  }
  function zoomAt(next,x,y) {
    if (!desktopZoom.matches) return;
    const page=pageAt(x,y);
    if(!page) return;
    const value=Math.max(1,Math.min(3,next));
    if(Math.abs(value-zoom)<0.001)return;
    const before=page.getBoundingClientRect();
    if(!before.width||!before.height)return;
    const rx=(x-before.left)/before.width, ry=(y-before.top)/before.height;
    zoom=value; layoutZoom();
    const after=page.getBoundingClientRect();
    viewer.scrollLeft+=after.left+rx*after.width-x;
    window.scrollBy({top:after.top+ry*after.height-y,behavior:"instant"});
  }
  viewer.addEventListener("wheel",e=>{
    if(!desktopZoom.matches||(!e.ctrlKey&&!e.metaKey)||!e.deltaY||!pages().length)return;
    if(e.cancelable)e.preventDefault();
    if(gestureScale!==null)return;
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1);
    zoomAt(zoom*Math.exp(-Math.max(-240,Math.min(240,dy))*.0025),e.clientX,e.clientY);
  },{passive:false});
  // Safari delivers trackpad pinch as gesture events.
  viewer.addEventListener("gesturestart",e=>{
    if(!desktopZoom.matches||!pages().length)return;
    if(e.cancelable)e.preventDefault();
    gestureScale=zoom;
  },{passive:false});
  viewer.addEventListener("gesturechange",e=>{
    if(gestureScale===null||!desktopZoom.matches)return;
    if(e.cancelable)e.preventDefault();
    const r=viewer.getBoundingClientRect();
    if(Number.isFinite(e.scale))zoomAt(gestureScale*e.scale,Number.isFinite(e.clientX)?e.clientX:r.left+r.width/2,Number.isFinite(e.clientY)?e.clientY:Math.max(0,r.top)+Math.min(r.height,window.innerHeight)/2);
  },{passive:false});
  viewer.addEventListener("gestureend",e=>{
    if(gestureScale===null)return;
    if(e.cancelable)e.preventDefault();
    gestureScale=null;
  },{passive:false});
  // Double-click non-link paper to zoom; drag the enlarged paper with a mouse.
  viewer.addEventListener("dblclick",e=>{
    if(!desktopZoom.matches||e.target.closest("a,button")||!e.target.closest(".resume-document-page"))return;
    e.preventDefault();zoomAt(zoom>1.001?1:1.8,e.clientX,e.clientY);
  });
  viewer.addEventListener("pointerdown",e=>{
    if(!desktopZoom.matches||zoom<=1.001||e.pointerType!=="mouse"||e.button!==0||e.target.closest("a,button")||!e.target.closest(".resume-document-page"))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewer.scrollLeft,top:window.scrollY,moved:false};
  });
  viewer.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    if(!drag.moved){drag.moved=true;viewer.setPointerCapture(e.pointerId);viewer.classList.add("resume-dragging")}
    viewer.scrollLeft=drag.left-dx;
    window.scrollTo({top:drag.top-dy,behavior:"instant"});
  });
  function endDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    drag=null;viewer.classList.remove("resume-dragging");
  }
  window.addEventListener("pointerup",endDrag);
  viewer.addEventListener("pointercancel",endDrag);
  viewer.addEventListener("lostpointercapture",endDrag);
  desktopZoom.addEventListener("change",()=>{zoom=1;gestureScale=null;layoutZoom()});
  if(typeof ResizeObserver==="function")new ResizeObserver(layoutZoom).observe(viewer);
  else window.addEventListener("resize",layoutZoom);

  const version = "20261204-bilingual";
  const pdfBase = "./assets/";
  const library = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
  let pdfjsPromise, started = false, language, revision = 0, loadingTask, renderTasks = [];
  function cancel() {
    renderTasks.forEach(task => { try { task.cancel(); } catch {} });
    renderTasks = [];
    if (loadingTask) { try { void loadingTask.destroy().catch(() => {}); } catch {} }
    loadingTask = null;
  }
  function status(label, url, retry) {
    const block = document.createElement("div");
    block.className = "resume-preview-status";
    const p = document.createElement("p"); p.textContent = label; block.append(p);
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = language === "ko" ? "PDF 열기" : "Open PDF"; block.append(a);
    if (retry) {
      const b = document.createElement("button"); b.type = "button";
      b.textContent = language === "ko" ? "다시 시도" : "Retry";
      b.onclick = () => { pdfjsPromise = null; sync(true); }; block.append(b);
    }
    viewer.replaceChildren(block);
  }
  function pdfjs() {
    if (!pdfjsPromise) pdfjsPromise = import(library + "pdf.min.mjs").then(m => {
      m.GlobalWorkerOptions.workerSrc = library + "pdf.worker.min.mjs";
      return m;
    });
    return pdfjsPromise;
  }
  async function render(url, token) {
    try {
      const lib = await pdfjs();
      if (token !== revision) return;
      loadingTask = lib.getDocument({url: new URL(url, document.baseURI).href, isEvalSupported:false});
      const pdf = await loadingTask.promise;
      if (token !== revision) return;
      viewer.replaceChildren();
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        if (token !== revision) return;
        const v = page.getViewport({scale:1});
        const div = document.createElement("div");
        div.className = "resume-document-page";
        div.dataset.resumePage = String(i);
        div.setAttribute("role","group");
        div.setAttribute("aria-label", (language === "ko" ? "이력서 페이지 " : "Resume page ") + i + " / " + pdf.numPages);
        div.style.aspectRatio = v.width + " / " + v.height;
        const canvas = document.createElement("canvas");
        const rendered = page.getViewport({scale:Math.min(3.2, Math.max(2.5, 1600 / v.width))});
        canvas.width = Math.ceil(rendered.width); canvas.height = Math.ceil(rendered.height);
        canvas.setAttribute("aria-hidden","true");
        div.append(canvas); viewer.append(div);
        const task = page.render({canvasContext:canvas.getContext("2d"), viewport:rendered});
        renderTasks.push(task);
        const [annotations, text] = await Promise.all([page.getAnnotations({intent:"display"}), page.getTextContent(), task.promise]);
        if (token !== revision) return;
        renderTasks = renderTasks.filter(t => t !== task);
        for (const annotation of annotations) {
          if (annotation.subtype !== "Link" || !annotation.rect || !annotation.url) continue;
          let target;
          try { target = new URL(annotation.url, document.baseURI); } catch { continue; }
          if (!["https:","http:","mailto:"].includes(target.protocol)) continue;
          const [x1,y1,x2,y2] = v.convertToViewportRectangle(annotation.rect);
          const x = Math.min(x1,x2), y = Math.min(y1,y2), w = Math.abs(x2-x1), h = Math.abs(y2-y1);
          const a = document.createElement("a"); a.className = "resume-document-link";
          a.href = target.href; a.target = "_blank"; a.rel = "noopener noreferrer";
          const label = text.items.filter(t => {
            if (!t.transform || !t.str) return false;
            const r = v.convertToViewportRectangle([t.transform[4],t.transform[5],t.transform[4]+t.width,t.transform[5]+t.height]);
            return Math.min(r[0],r[2]) < x+w && Math.max(r[0],r[2]) > x && Math.min(r[1],r[3]) < y+h && Math.max(r[1],r[3]) > y;
          }).map(t => t.str).join(" ").trim() || target.hostname || target.href;
          a.setAttribute("aria-label",label); a.title = label;
          Object.assign(a.style,{left:100*x/v.width+"%",top:100*y/v.height+"%",width:100*w/v.width+"%",height:100*h/v.height+"%"});
          div.append(a);
        }
      }
    } catch(error) {
      if (token !== revision) return;
      console.warn("Resume preview unavailable", error);
      status(language === "ko" ? "미리보기를 불러올 수 없습니다." : "The preview could not be loaded.",url,true);
    }
  }
  function sync(force = false) {
    const next = root.lang.toLowerCase().startsWith("ko") ? "ko" : "en";
    if (!force && next === language) return;
    language = next;
    zoom=1;layoutZoom();
    const filename = language === "ko" ? "Resume_Sihun_Wang_KO.pdf" : "Resume_Sihun_Wang.pdf";
    const url = pdfBase + filename + "?v=" + version;
    links.forEach(a => { a.href = url; if (a.hasAttribute("download")) a.download = filename; });
    const token = ++revision;
    cancel();
    status(language === "ko" ? "이력서 미리보기" : "Resume preview",url,false);
    if (started) void render(url,token);
  }
  new MutationObserver(() => sync()).observe(root,{attributes:true,attributeFilter:["lang"]});
  sync();
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      started = true; observer.disconnect(); sync(true);
    },{rootMargin:"400px"});
    observer.observe(viewer);
  } else { started = true; sync(true); }
})();
