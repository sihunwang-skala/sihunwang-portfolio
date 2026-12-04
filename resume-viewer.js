/* The preview and download always use the same language-specific PDF.
 * PDF.js is lazy-loaded only when the resume approaches the viewport.
 */
(() => {
  const viewer = document.querySelector("[data-resume-viewer]");
  if (!viewer) return;
  const links = document.querySelectorAll(".v2-resume-link[download], .header-resume-link, .side-resume-link");
  const root = document.documentElement;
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
