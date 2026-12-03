/* Cookieless event counts only. No persistent visitor IDs or visit history. */
(function installPortfolioNotifications(w) {
  const d=w.document,n=w.navigator,l=w.location;
  if(l.protocol!=="https:" || l.hostname!=="sihunwang-skala.github.io" || !l.pathname.startsWith("/sihunwang-portfolio/") || w.__portfolioNotifications) return;
  w.__portfolioNotifications=true;
  // Owner Mode is a local notification preference, not authentication.
  const ownerKey="portfolio:owner-mode";
  let owner=false, changed=false;
  try { owner=w.localStorage.getItem(ownerKey)==="1"; } catch {}
  try {
    const url=new w.URL(l.href);
    const mode=url.searchParams.get("owner-mode");
    if(mode==="on" || mode==="off"){
      changed=true;
      owner=mode==="on";
      let saved=false;
      try {
        if(owner)w.localStorage.setItem(ownerKey,"1");
        else w.localStorage.removeItem(ownerKey);
        saved=true;
      } catch {}
      if(saved){
        url.searchParams.delete("owner-mode");
        w.history.replaceState(w.history.state,"",url.href);
      }
      console.info("Portfolio Owner Mode: "+(owner?"ON":"OFF")+(saved?"":" (this page only; storage unavailable)"));
    }
  } catch {}
  w.__portfolioOwnerMode=owner;
  // Remove legacy persistent visit history on the next page load, including owner visits.
  try { w.localStorage.removeItem("portfolio:analytics-state-v1"); } catch {}
  if(owner || changed) return;

  const endpoint="https://formsubmit.co/ajax/swwk10@gmail.com";
  const CONSENT="portfolio:analytics-consent-v1";
  const blocked=()=>n.globalPrivacyControl===true || n.doNotTrack==="1" || w.doNotTrack==="1";
  const isOwner=()=>{try{return w.localStorage.getItem(ownerKey)==="1"}catch{return w.__portfolioOwnerMode===true}};
  // Preserve an existing opt-out, but remove obsolete allow/basic consent records.
  const readDenied=()=>{try{return JSON.parse(w.localStorage.getItem(CONSENT)||"null")?.choice==="deny"}catch{return false}};
  let denied=readDenied(), running=false, started=false;
  if(!denied){try{w.localStorage.removeItem(CONSENT)}catch{}}
  const basicPermitted=()=>!isOwner()&&!blocked()&&!denied;
  const canTrack=basicPermitted;
  const pages={home:"Home",about:"About",experience:"Experience",projects:"Projects",education:"Education",awards:"Awards & Contribution",resume:"Resume","health-agent":"Health Agent","l10n-agent":"L10n Quality Agent"};
  const path=l.pathname.replace(/^\/sihunwang-portfolio\//,"").replace(/index\.html$/,"").replace(/\/$/,"");
  const page=pages[path||"home"]||"Portfolio";
  const projects={
    "proj-health":"Health Agent","proj-l10n":"L10n Quality Agent","proj-pipeline":"Data Automation Pipeline","proj-interview":"Real-time Mock Interview","proj-lightweight-cnn":"Lightweight Neural Networks","proj-usage":"AI Usage Bar"
  };

  const ua=n.userAgent||"";
  const browser=/Instagram/i.test(ua)?"Instagram":/FBAN|FBAV/i.test(ua)?"Facebook":/NAVER\//i.test(ua)?"Naver":/Line\//i.test(ua)?"LINE":/OPR\//i.test(ua)?"Opera":/Edg\//i.test(ua)?"Edge":/KAKAOTALK/i.test(ua)?"KakaoTalk":/LinkedInApp/i.test(ua)?"LinkedIn":/SamsungBrowser/i.test(ua)?"Samsung Internet":/Firefox|FxiOS/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"Other";
  const os=/Android/i.test(ua)?"Android":/iPhone|iPad|iPod/i.test(ua)?"iOS":/Windows/i.test(ua)?"Windows":/Macintosh|Mac OS X/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Other";
  const device=n.userAgentData?.mobile||/Mobi|Android|iPhone|iPad/i.test(ua)?"Mobile":"Desktop";
  // Broad categories only; never concatenate into a stable device identifier.
  const primaryLanguage=()=>{const lang=String(n.language||"").split("-")[0].toLowerCase();return ["ko","en","ja","zh","es","fr","de","pt","it","ru","vi","id","th","ar","hi"].includes(lang)?lang:"Other/unknown"};
  const siteLanguage=()=>d.documentElement.lang==="ko"?"ko":"en";
  const parse=(s,base)=>{try{return new w.URL(s,base)}catch{return null}};

  const campaign=()=>{
    const u=parse(l.href,l.href);
    const val=(u?.searchParams.get("utm_source")||"").toLowerCase().replace(/\.com$/,"");
    return ["linkedin","github","email","chatgpt","wanted","jumpit","saramin","jobkorea","direct"].includes(val)?val:"Unspecified";
  };
  const transport=fields=>{
    try{void w.fetch(endpoint,{method:"POST",headers:{Accept:"application/json"},body:new w.URLSearchParams(fields),keepalive:true,credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>{})}catch{}
  };
  const iso=t=>new Date(t).toISOString();
  // Basic events contain no visitor identifier, sequence, second-level timestamp or stored history.
  // Referrers are grouped into common channels instead of reporting arbitrary hostnames.
  const basicSource=()=>{
    const u=d.referrer?parse(d.referrer,l.href):null;
    if(!u)return "Direct or unavailable";
    if(u.origin===l.origin)return "Internal navigation";
    const host=u.hostname.toLowerCase();
    const channels={"linkedin.com":"LinkedIn","github.com":"GitHub","google.com":"Google","google.co.kr":"Google","naver.com":"Naver","daum.net":"Daum","bing.com":"Bing","chatgpt.com":"ChatGPT","wanted.co.kr":"Wanted","jumpit.saramin.co.kr":"Jumpit","saramin.co.kr":"Saramin","jobkorea.co.kr":"JobKorea"};
    for(const [domain,label] of Object.entries(channels))if(host===domain||host.endsWith("."+domain))return label;
    return "Other external site";
  };
  const basicRecord=(type,detail,extra={})=>{
    if(!basicPermitted())return false;
    const fields={_subject:"Portfolio | Basic analytics | "+iso(Date.now()).slice(0,10),_template:"table",
      mode:"Basic counts (not a visitor ID)",event:type,detail,page,
      referring_channel:basicSource(),campaign_source:campaign(),
      device_type:device,operating_system:os,browser_or_app:browser,browser_language:primaryLanguage(),
      site_language:siteLanguage(),occurred_at_utc_minute:iso(Date.now()).slice(0,16)+"Z",count:"1"};
    if(type==="Page engagement"){
      const t=Math.max(0,Number(extra.visible_seconds_delta)||0);
      fields.visible_time_range=t<30?"10–29 sec":t<60?"30–59 sec":t<180?"1–2 min":t<600?"3–9 min":"10+ min";
      fields.scroll_depth_range=String(Math.min(100,Math.floor((Number(extra.max_scroll_percent)||0)/25)*25))+"%+";
    }
    // Never include voluntary name/role in basic analytics, or infer a visitor ID.
    transport(fields);return true;
  };
  const record=(type,detail,extra={})=>running&&basicPermitted()?basicRecord(type,detail,extra):false;
  const targetProject=(anchor,url)=>{
    const card=anchor.closest("[id^='proj-']");
    if(card&&projects[card.id])return projects[card.id];
    if(url.origin===l.origin){
      if(url.pathname.endsWith("/health-agent/")||url.pathname.endsWith("/health-agent/index.html"))return projects["proj-health"];
      if(url.pathname.endsWith("/l10n-agent/")||url.pathname.endsWith("/l10n-agent/index.html"))return projects["proj-l10n"];
      if(projects[url.hash.slice(1)])return projects[url.hash.slice(1)];
    }
    if(url.hostname==="github.com"){
      const p=url.pathname.toLowerCase();
      if(p.startsWith("/sihunwang-skala/realtime-mock-interview"))return projects["proj-interview"];
      if(p.startsWith("/sihunwang-skala/ai-usage-bar"))return projects["proj-usage"];
      if(p.startsWith("/sihunwang-skala/l10n-quality-agent"))return projects["proj-l10n"];
      if(p.startsWith("/sihunwang-skala/health-coach-multi-agent"))return projects["proj-health"];
    }
    return null;
  };

  const dedup=new Map();
  const allow=(key,ms)=>{const now=Date.now();if(now-(dedup.get(key)||0)<ms)return false;dedup.set(key,now);return true};
  const onClick=e=>{
    if(!running||!canTrack()||!e.isTrusted||(e.type==="auxclick"&&e.button!==1)||(e.type==="click"&&e.button!==0))return;
    const a=e.target?.closest?.("a[href]");if(!a)return;
    const u=parse(a.href,l.href);if(!u)return;
    if(u.origin===l.origin && /\/Resume_Sihun_Wang\.pdf$/i.test(u.pathname) && a.hasAttribute("download")){
      if(e.type==="click" && a.matches(".v2-resume-link") && typeof d.querySelector("[data-resume-dialog]")?.showModal==="function")return;
      if(allow("resume",3000))record("Resume download click","Resume PDF");return;
    }
    const p=targetProject(a,u);
    if(p){if(allow("project:"+p,3000))record("Project click",p);return}
    // Only known contact, portfolio, and resume link categories. Never send arbitrary URL parameters.
    let category=null;
    if(a.matches(".resume-document-link"))category="Resume reference: "+(a.getAttribute("aria-label")||"Reference").slice(0,120);
    else if(u.protocol==="mailto:")category="Email contact";
    else if(u.hostname==="www.linkedin.com"||u.hostname==="linkedin.com")category="LinkedIn";
    else if(u.hostname==="github.com")category="GitHub";
    else if(u.origin===l.origin && u.hash && pages[u.hash.slice(1)])category="Section: "+pages[u.hash.slice(1)];
    if(category&&allow("link:"+category,3000))record("Link click",category);
  };
  const sectionNames={...pages,top:"Home",context:"Context","system-problem":"System problem",define:"Problem definition",decision:"Design decisions",build:"Implementation",approach:"Approach",architecture:"Architecture",evaluation:"Evaluation",results:"Results",product:"Product","product-more":"Product details",safety:"Safety",more:"Additional details","related-work":"Related projects",overview:"Overview",cases:"Cases"};
  const sectionSeen=new Set(),sectionTimers=new Map();
  let observer=null,visibleStart=null,visibleMs=0,reportedSeconds=0,depth=0;
  const nowMs=()=>w.performance?.now?.()??Date.now();
  const onScroll=()=>{
    if(!running||!canTrack())return;
    const root=d.documentElement, distance=Math.max(0,root.scrollHeight-w.innerHeight);
    if(distance>0)depth=Math.max(depth,Math.min(100,Math.round((w.scrollY||0)/distance*100)));
  };
  const updateVisible=()=>{if(visibleStart!==null){visibleMs+=Math.max(0,nowMs()-visibleStart);visibleStart=null}};
  const engagement=()=>{
    updateVisible();
    const total=Math.floor(visibleMs/1000),delta=total-reportedSeconds;
    if(running&&canTrack()&&delta>=10){
      if(record("Page engagement",page,{page_visible_seconds:String(total),visible_seconds_delta:String(delta),max_scroll_percent:String(depth)},true))reportedSeconds=total;
    }
  };
  const visibility=()=>{
    if(!running||!canTrack())return;
    if(d.visibilityState==="hidden"){engagement();for(const timer of sectionTimers.values())w.clearTimeout(timer);sectionTimers.clear()}
    else if(visibleStart===null)visibleStart=nowMs();
  };
  const stop=()=>{
    running=false;visibleStart=null;observer?.disconnect();observer=null;
    for(const timer of sectionTimers.values())w.clearTimeout(timer);
    sectionTimers.clear();sectionSeen.clear();dedup.clear();
  };
  const start=()=>{
    if(running||!canTrack())return;
    running=true;visibleMs=0;reportedSeconds=0;depth=0;
    visibleStart=d.visibilityState==="hidden"?null:nowMs();
    record("Page view",page);
    if(!running)return;
    if(!started){
      started=true;
      d.addEventListener("click",onClick,true);d.addEventListener("auxclick",onClick,true);
      d.addEventListener("visibilitychange",visibility);
      w.addEventListener("pagehide",engagement);
      w.addEventListener("pageshow",e=>{if(e.persisted&&running&&canTrack()){visibleMs=0;reportedSeconds=0;depth=0;visibleStart=d.visibilityState==="hidden"?null:nowMs();record("Page view",page)}});
      w.addEventListener("scroll",onScroll,{passive:true});
    }
    if(typeof w.IntersectionObserver==="function"){
      observer=new w.IntersectionObserver(entries=>{
        for(const e of entries){
          const id=e.target.id;
          if(!e.isIntersecting){w.clearTimeout(sectionTimers.get(id));sectionTimers.delete(id);continue}
          if(!running||sectionSeen.has(id)||sectionTimers.has(id)||d.visibilityState==="hidden")continue;
          sectionTimers.set(id,w.setTimeout(()=>{
            sectionTimers.delete(id);
            if(!running||!canTrack()||d.visibilityState==="hidden")return;
            sectionSeen.add(id);record("Section viewed",sectionNames[id]||projects[id]);
          },2000));
        }
      },{threshold:0,rootMargin:"-25% 0px -50% 0px"});
      d.querySelectorAll("section[id], [id^='proj-']").forEach(el=>{if(sectionNames[el.id]||projects[el.id])observer.observe(el)});
    }
  };
  // The optional name/role are deliberately submitted by the visitor; no identity lookup.
  w.__portfolioAnalytics={resumeDownload(name,role){
    if(isOwner())return;
    const fields={};if(name)fields.name=String(name).slice(0,150);if(role)fields.role=String(role).slice(0,150);
    if(basicPermitted())record("Resume download requested","Resume PDF");
    if(Object.keys(fields).length)transport({_subject:"Portfolio | Resume details voluntarily shared",_template:"table",event:"Resume details shared",...fields});
  }};
  w.addEventListener("storage",e=>{
    if(e.key===ownerKey&&isOwner()){stop();return}
    if(e.key!==CONSENT&&e.key!==null)return;
    denied=readDenied();
    if(!canTrack())stop();else start();
  });
  start();
})(window);
