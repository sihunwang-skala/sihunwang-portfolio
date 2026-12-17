/* Cookieless tab-session analytics; no persistent visitor ID. */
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
  if(owner || changed){
    try { w.sessionStorage.removeItem("portfolio:tab-session-v2"); } catch {}
    if(owner){
      const footer=d.querySelector(".v2-footer");
      if(footer){
        const status=d.createElement("small");
        status.textContent="Owner Mode ON / 본인 방문 알림 제외";
        status.style.cssText="display:block;opacity:.75;font-size:.75rem";
        footer.append(status);
      }
    }
    return;
  }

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
  const SESSION="portfolio:tab-session-v2", IDLE=30*60*1000, MAX_AGE=4*60*60*1000;
  let memorySession=null;
  const clearSession=()=>{memorySession=null;try{w.sessionStorage.removeItem(SESSION)}catch{}};
  const getSession=()=>{
    if(!canTrack())return null;
    const now=Date.now();let x=memorySession;
    try{x=JSON.parse(w.sessionStorage.getItem(SESSION)||"null")||x}catch{}
    if(!x?.id||now-x.last>=IDLE||now-x.start>=MAX_AGE){
      if(!w.crypto?.randomUUID)return null;
      x={id:w.crypto.randomUUID(),start:now,last:now,seq:0,pageViews:0,visibleSeconds:0,projectClicks:0};
    }
    x.last=now;memorySession=x;return x;
  };
  const saveSession=x=>{memorySession=x;try{w.sessionStorage.setItem(SESSION,JSON.stringify(x))}catch{}};
  if(!canTrack())clearSession();
  const pages={home:"Home",about:"About",experience:"Experience",projects:"Projects",education:"Education",awards:"Awards & Contribution",resume:"Resume","health-agent":"Health Agent","l10n-agent":"L10n Quality Agent"};
  const path=l.pathname.replace(/^\/sihunwang-portfolio\//,"").replace(/index\.html$/,"").replace(/\/$/,"");
  const page=pages[path||"home"]||"Portfolio";
  const projects={
    "proj-health":"Health Agent","proj-l10n":"L10n Quality Agent","proj-pipeline":"Data Automation Pipeline","proj-interview":"AI Pitch Coach","proj-lightweight-cnn":"Lightweight Neural Networks","proj-usage":"AI Usage Bar"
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
    if(isOwner())return;
    try{void w.fetch(endpoint,{method:"POST",headers:{Accept:"application/json"},body:new w.URLSearchParams(fields),keepalive:true,credentials:"omit",referrerPolicy:"strict-origin-when-cross-origin"})
      .then(async response=>{
        if(!response.ok)throw Error("HTTP "+response.status);
        const result=await response.json();
        if(result.success!==true&&result.success!=="true")throw Error("FormSubmit rejected submission");
      }).catch(error=>console.warn("Portfolio notification failed:",error.message))}
    catch(error){console.warn("Portfolio notification failed:",error.message)}
  };
  const iso=t=>new Date(t).toISOString();
  // Short-lived tab-session only; no identity, persistent browser ID or full URL.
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
    const session=getSession();
    if(session){
      if(type==="Page view"){if(session.pageViews===0)type="Website visit";session.pageViews++}
      if(type==="Project click")session.projectClicks++;
      if(type==="Page engagement")session.visibleSeconds+=Math.max(0,Number(extra.visible_seconds_delta)||0);
      session.seq++;saveSession(session);
    }
    const fields={_subject:session?"Portfolio | Session "+session.id:"Portfolio | Basic analytics | "+iso(Date.now()).slice(0,10),_template:"table",
      mode:session?"Tab session (not a visitor ID)":"Basic counts",event:type,detail,page,
      referring_channel:basicSource(),campaign_source:campaign(),
      device_type:device,operating_system:os,browser_or_app:browser,browser_language:primaryLanguage(),
      site_language:siteLanguage(),occurred_at_utc_minute:iso(Date.now()).slice(0,16)+"Z",count:"1"};
    if(session)Object.assign(fields,{session_id:session.id,event_sequence:String(session.seq),session_page_views:String(session.pageViews),session_project_clicks:String(session.projectClicks),session_visible_seconds_estimate:String(session.visibleSeconds)});
    if(type==="Section engagement")fields.section_visible_seconds=String(Math.max(0,Math.round(Number(extra.section_seconds)||0)));
    if(type==="Page engagement"){
      const t=Math.max(0,Number(extra.visible_seconds_delta)||0);
      fields.visible_seconds=String(Math.round(t));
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
      if(p.startsWith("/sihunwang-skala/ai-pitch-coach")||p.startsWith("/sihunwang-skala/realtime-mock-interview"))return projects["proj-interview"];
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
    if(u.origin===l.origin && /\/Resume_Sihun_Wang(?:_KO)?\.pdf$/i.test(u.pathname) && a.hasAttribute("download")){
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
  const sectionSeen=new Set(),sectionTimers=new Map(),sectionActive=new Map(),sectionPresent=new Set(),sectionAccumulated=new Map();
  let observer=null,visibleStart=null,visibleMs=0,reportedSeconds=0,depth=0;
  const nowMs=()=>w.performance?.now?.()??Date.now();
  const onScroll=()=>{
    if(!running||!canTrack())return;
    const root=d.documentElement, distance=Math.max(0,root.scrollHeight-w.innerHeight);
    if(distance>0)depth=Math.max(depth,Math.min(100,Math.round((w.scrollY||0)/distance*100)));
  };
  const finishSection=(id)=>{
    if(!sectionActive.has(id))return;
    const ms=Math.max(0,nowMs()-sectionActive.get(id));sectionActive.delete(id);
    const total=(sectionAccumulated.get(id)||0)+ms, seconds=Math.floor(total/1000);
    if(seconds>=2&&running&&canTrack()&&record("Section engagement",sectionNames[id]||projects[id],{section_seconds:seconds}))sectionAccumulated.set(id,total-seconds*1000);
    else sectionAccumulated.set(id,total);
  };
  const pauseSections=()=>{for(const id of [...sectionActive.keys()])finishSection(id)};
  const updateVisible=()=>{if(visibleStart!==null){visibleMs+=Math.max(0,nowMs()-visibleStart);visibleStart=null}};
  const engagement=()=>{
    updateVisible();pauseSections();
    const total=Math.floor(visibleMs/1000),delta=total-reportedSeconds;
    if(running&&canTrack()&&delta>=10){
      if(record("Page engagement",page,{page_visible_seconds:String(total),visible_seconds_delta:String(delta),max_scroll_percent:String(depth)},true))reportedSeconds=total;
    }
  };
  const visibility=()=>{
    if(!running||!canTrack())return;
    if(d.visibilityState==="hidden"){engagement();for(const timer of sectionTimers.values())w.clearTimeout(timer);sectionTimers.clear()}
    else if(visibleStart===null){visibleStart=nowMs();for(const id of sectionPresent)sectionActive.set(id,nowMs())}
  };
  const stop=()=>{
    running=false;visibleStart=null;observer?.disconnect();observer=null;
    for(const timer of sectionTimers.values())w.clearTimeout(timer);
    sectionTimers.clear();sectionSeen.clear();sectionActive.clear();sectionPresent.clear();sectionAccumulated.clear();dedup.clear();clearSession();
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
          if(!e.isIntersecting){sectionPresent.delete(id);finishSection(id);w.clearTimeout(sectionTimers.get(id));sectionTimers.delete(id);continue}
          sectionPresent.add(id);
          if(running&&canTrack()&&d.visibilityState!=="hidden"&&!sectionActive.has(id))sectionActive.set(id,nowMs());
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
    if((e.key===ownerKey||e.key===null)&&isOwner()){stop();return}
    if(e.key!==CONSENT&&e.key!==null)return;
    denied=readDenied();
    if(!canTrack())stop();else start();
  });
  // Inline footer only; no consent popup.
  const footer=d.querySelector(".v2-footer");
  if(footer){
    const details=d.createElement("details"),summary=d.createElement("summary"),notice=d.createElement("p"),button=d.createElement("button");
    summary.textContent="Privacy / 개인정보";
    notice.style.maxWidth="38rem";notice.style.fontSize="0.85rem";notice.style.whiteSpace="normal";
    button.type="button";
    const draw=()=>{
      const ko=siteLanguage()==="ko";
      notice.textContent=ko?"포트폴리오 개선을 위해 무작위 탭 세션 ID, 페이지 및 섹션 열람, 클릭, 표시 시간, 대략적인 기기 및 유입 정보를 FormSubmit을 통해 소유자의 이메일로 전송합니다. 세션은 30분 비활동 또는 최대 4시간 후 갱신되며 재방문 추적용 ID, 쿠키, 지문 식별은 사용하지 않습니다. FormSubmit은 통신 과정에서 IP 등 네트워크 정보를 처리할 수 있고 이메일 기록은 별도로 남습니다. 아래에서 분석을 끌 수 있습니다.":"To improve this portfolio, a random tab-session ID, page and section views, clicks, visible time, broad device and referral categories are emailed to the owner via FormSubmit. Sessions rotate after 30 minutes of inactivity or 4 hours; no persistent visitor ID, cookies or fingerprinting. FormSubmit may process network information including IP; emails may be retained separately. You may disable analytics below.";
      button.textContent=blocked()?(ko?"브라우저 설정으로 분석 꺼짐":"Analytics disabled by browser preference"):denied?(ko?"분석 켜기":"Enable analytics"):(ko?"분석 끄기":"Disable analytics");
      button.disabled=blocked();
    };
    button.onclick=()=>{
      denied=!denied;
      try{if(denied)w.localStorage.setItem(CONSENT,JSON.stringify({choice:"deny"}));else w.localStorage.removeItem(CONSENT)}catch{}
      if(denied)stop();else start();draw();
    };
    details.append(summary,notice,button);footer.append(details);draw();
    if(typeof w.MutationObserver==="function")new w.MutationObserver(draw).observe(d.documentElement,{attributes:true,attributeFilter:["lang"]});
  }
  start();
})(window);
