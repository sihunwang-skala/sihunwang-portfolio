/* Minimal cookieless counts by default; detailed visitor IDs only on opt-in. */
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
  if(owner || changed){
    if(owner){try{w.localStorage.removeItem("portfolio:analytics-state-v1")}catch{}}
    return;
  }

  const endpoint="https://formsubmit.co/ajax/swwk10@gmail.com";
  const CONSENT="portfolio:analytics-consent-v1",STATE="portfolio:analytics-state-v1";
  const HALF_HOUR=30*60*1000, RETENTION=180*86400000, MAX_TRAIL=16;
  const blocked=()=>n.globalPrivacyControl===true || n.doNotTrack==="1" || w.doNotTrack==="1";
  const load=k=>{try{return JSON.parse(w.localStorage.getItem(k)||"null")}catch{return null}};
  const save=(k,v)=>{try{w.localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const erase=k=>{try{w.localStorage.removeItem(k)}catch{}};
  let consent=load(CONSENT), state=load(STATE), running=false, started=false;
  const isOwner=()=>{try{return w.localStorage.getItem(ownerKey)==="1"}catch{return w.__portfolioOwnerMode===true}};
  const permitted=()=>!isOwner()&&!blocked()&&consent?.choice==="allow"&&Date.now()-consent.at<RETENTION;
  const basicPermitted=()=>!isOwner()&&!blocked()&&consent?.choice!=="deny";
  const canTrack=()=>permitted()||basicPermitted();
  const clearState=()=>{state=null;erase(STATE)};
  if(!permitted())clearState();
  const randomId=()=>{
    if(typeof w.crypto?.randomUUID==="function")return w.crypto.randomUUID();
    const bytes=new Uint8Array(16);w.crypto.getRandomValues(bytes);
    return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  };
  const pages={home:"Home",about:"About",experience:"Experience",projects:"Projects",education:"Education",awards:"Awards & Contribution",resume:"Resume","health-agent":"Health Agent","l10n-agent":"L10n Quality Agent"};
  const path=l.pathname.replace(/^\/sihunwang-portfolio\//,"").replace(/index\.html$/,"").replace(/\/$/,"");
  const page=pages[path||"home"]||"Portfolio";
  const projects={
    "proj-health":"Health Agent","proj-l10n":"L10n Quality Agent","proj-pipeline":"Data Automation Pipeline","proj-interview":"Real-time Mock Interview","proj-lightweight-cnn":"Lightweight Neural Networks","proj-usage":"AI Usage Bar"
  };

  const ua=n.userAgent||"";
  const browser=/Edg\//i.test(ua)?"Edge":/KAKAOTALK/i.test(ua)?"KakaoTalk":/LinkedInApp/i.test(ua)?"LinkedIn":/SamsungBrowser/i.test(ua)?"Samsung Internet":/Firefox|FxiOS/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"Other";
  const os=/Android/i.test(ua)?"Android":/iPhone|iPad|iPod/i.test(ua)?"iOS":/Windows/i.test(ua)?"Windows":/Macintosh|Mac OS X/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Other";
  const device=n.userAgentData?.mobile||/Mobi|Android|iPhone|iPad/i.test(ua)?"Mobile":"Desktop";
  const parse=(s,base)=>{try{return new w.URL(s,base)}catch{return null}};
  const source=()=>{const u=d.referrer?parse(d.referrer,l.href):null;return u?(u.origin===l.origin?"Internal navigation":u.hostname):"Direct or unavailable"};

  const campaign=()=>{
    const u=parse(l.href,l.href);
    const val=(u?.searchParams.get("utm_source")||"").toLowerCase().replace(/\.com$/,"");
    return ["linkedin","github","email","chatgpt","wanted","jumpit","saramin","jobkorea","direct"].includes(val)?val:"Unspecified";
  };
  const transport=fields=>{
    try{void w.fetch(endpoint,{method:"POST",headers:{Accept:"application/json"},body:new w.URLSearchParams(fields),keepalive:true,credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>{})}catch{}
  };
  const iso=t=>new Date(t).toISOString();
  // Basic events contain no identifier, event sequence, exact client timestamp or stored history.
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
      device_type:device,count:"1"};
    if(type==="Page engagement"){
      const t=Math.max(0,Number(extra.visible_seconds_delta)||0);
      fields.visible_time_range=t<30?"10–29 sec":t<60?"30–59 sec":t<180?"1–2 min":t<600?"3–9 min":"10+ min";
      fields.scroll_depth_range=String(Math.min(100,Math.floor((Number(extra.max_scroll_percent)||0)/25)*25))+"%+";
    }
    // Never include voluntary name/role in basic analytics, or infer a visitor ID.
    transport(fields);return true;
  };
  const sessionState=(passive=false)=>{
    if(!running||!permitted())return null;
    const now=Date.now(), stored=load(STATE);
    if(stored?.visitorId && stored.lastSeen && now-stored.lastSeen<RETENTION)state=stored;
    if(!state?.visitorId || now-state.lastSeen>=RETENTION){
      if(passive)return null;
      state={visitorId:randomId(),firstSeen:now,lastSeen:now,visits:0,session:null};
    }
    const fresh=!state.session || now-state.session.lastActivity>=HALF_HOUR;
    if(fresh){
      if(passive)return null;
      state.visits++;
      state.session={id:randomId(),started:now,lastActivity:now,entryPage:page,referrer:source(),campaign:campaign(),sequence:0,pageViews:0,projectClicks:0,resumeDownloads:0,visibleSeconds:0,trail:[]};
    }
    state.lastSeen=now;
    state.session.lastActivity=now;
    return {state,session:state.session,fresh};
  };
  const record=(type,detail,extra={},passive=false)=>{
    if(!running||!canTrack())return false;
    if(!permitted())return basicRecord(type,detail,extra);
    try{
      const x=sessionState(passive);if(!x)return false;
      const {state:s,session:t,fresh}=x;
      if(type==="Page view"&&fresh)type="Website visit";
      if(type==="Page view"||type==="Website visit")t.pageViews++;
      if(type==="Project click")t.projectClicks++;
      if(type==="Resume download requested"||type==="Resume download click")t.resumeDownloads++;
      if(type==="Page engagement")t.visibleSeconds+=Number(extra.visible_seconds_delta)||0;
      t.sequence++;
      t.trail.push(iso(Date.now()).slice(11,19)+" UTC | "+type+" | "+detail);
      t.trail=t.trail.slice(-MAX_TRAIL);
      // If persistent storage is unavailable, do not pretend to identify repeat visitors.
      if(!save(STATE,s)){running=false;clearState();return false}
      transport({_subject:"Portfolio | Visitor "+s.visitorId,_template:"table",
        event:type,detail,visitor_id:s.visitorId,visitor_status:s.visits===1?"First visit":"Returning",
        visit_count:String(s.visits),first_seen:iso(s.firstSeen),session_id:t.id,
        session_started:iso(t.started),event_sequence:String(t.sequence),occurred_at:iso(Date.now()),
        page,entry_page:t.entryPage,referring_site:t.referrer,campaign_source:t.campaign,
        device_type:device,operating_system:os,browser_or_app:browser,browser_language:n.language||"Unknown",
        session_page_views:String(t.pageViews),session_project_clicks:String(t.projectClicks),
        session_resume_requests:String(t.resumeDownloads),session_visible_seconds_estimate:String(t.visibleSeconds),
        recent_events:t.trail.join("\n"),...extra});
      return true;
    }catch{return false}
  };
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
    // Persistent storage and cryptographic randomness are needed only for opt-in visitor IDs.
    if(permitted()){try{if(!w.crypto?.getRandomValues||!save(CONSENT,consent))return}catch{return}}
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
    if(permitted()&&record("Resume download requested","Resume PDF",fields))return;
    if(basicPermitted())record("Resume download requested","Resume PDF");
    if(Object.keys(fields).length)transport({_subject:"Portfolio | Resume details voluntarily shared",_template:"table",event:"Resume details shared",...fields});
  }};
  // Small privacy preference control, available on every tracked page.
  const ui=d.createElement("div");ui.id="portfolio-analytics-preferences";
  const root=ui.attachShadow({mode:"open"});
  const style=d.createElement("style");
  style.textContent=`:host{position:fixed;z-index:2147480000;right:14px;bottom:14px;font:13px/1.5 system-ui,sans-serif;color:#15191f}button,a{font:inherit}button{cursor:pointer}#settings{border:1px solid #bbc1c9;background:#fff;color:#313945;border-radius:6px;padding:4px 9px;font-size:12px;box-shadow:0 1px 5px #0001}#panel{width:min(330px,calc(100vw - 28px));box-sizing:border-box;background:#fff;color:#15191f;border:1px solid #d3d7dd;border-radius:9px;padding:14px;box-shadow:0 3px 16px #0002}#panel[hidden]{display:none}#panel p{margin:0 0 10px}#panel strong{display:block;margin-bottom:5px}#actions{display:flex;gap:8px;flex-wrap:wrap}#actions button{border:1px solid #bec5cc;border-radius:5px;padding:6px 10px;background:#fff;color:#15191f}#allow{background:#18212b!important;color:#fff!important;border-color:#18212b!important}#status{font-size:12px;color:#59616b}a{color:#245b9b}button:focus-visible{outline:2px solid #245b9b;outline-offset:2px}`;
  root.append(style);
  const panel=d.createElement("div");panel.id="panel";panel.setAttribute("role","region");
  const settings=d.createElement("button");settings.id="settings";settings.type="button";
  root.append(panel,settings);d.body.append(ui);
  let expanded=false;
  const draw=()=>{
    const ko=d.documentElement.lang==="ko";
    settings.textContent=ko?"방문 분석 설정":"Analytics privacy";
    settings.setAttribute("aria-expanded",String(expanded));
    panel.hidden=!expanded;settings.hidden=expanded;
    panel.setAttribute("aria-label",ko?"방문 분석 설정":"Analytics privacy");
    panel.innerHTML=ko?
      '<strong>방문 분석 및 개인정보</strong><p>기본 분석은 쿠키나 방문자 ID 없이 페이지 조회, 링크 클릭, 유입 채널, 기기 유형, 대략적인 표시 시간 및 스크롤 범위를 집계하기 위한 이벤트를 FormSubmit을 통해 사이트 소유자에게 이메일로 전송합니다. FormSubmit은 통신 과정에서 IP 등 네트워크 정보를 처리할 수 있습니다.</p><p>상세 분석을 선택하면 무작위 브라우저 ID와 방문별 행동 순서가 추가됩니다. 브라우저 기록은 최대 180일간 유지되며 이메일 기록은 별도로 보관될 수 있습니다. 언제든 분석을 끌 수 있습니다.</p><p><a href="https://formsubmit.co/privacy.pdf" target="_blank" rel="noopener noreferrer">FormSubmit 개인정보 처리 안내</a></p><div id="actions"><button id="allow" type="button">상세 분석 허용</button><button id="basic" type="button">기본 분석만</button><button id="deny" type="button">모든 분석 끄기</button></div><p id="status"></p>':
      '<strong>Analytics and privacy</strong><p>Basic analytics sends events for page and link counts, referring channel, device category, approximate visible time and scroll ranges via FormSubmit email to the site owner, without cookies or visitor IDs. FormSubmit may process IP and other network information during transmission.</p><p>Optional detailed analytics adds a random browser ID and visit history. Browser records are kept for up to 180 days; email records may be retained separately. You can disable all analytics at any time.</p><p><a href="https://formsubmit.co/privacy.pdf" target="_blank" rel="noopener noreferrer">FormSubmit privacy notice</a></p><div id="actions"><button id="allow" type="button">Allow detailed</button><button id="basic" type="button">Basic only</button><button id="deny" type="button">Disable all</button></div><p id="status"></p>';
    const status=panel.querySelector("#status");
    status.textContent=blocked()?(ko?"브라우저 개인정보 보호 설정에 따라 분석이 비활성화되어 있습니다.":"Analytics disabled by browser privacy preference."):(permitted()?(ko?"상세 분석 허용됨":"Detailed analytics enabled"):basicPermitted()?(ko?"기본 분석만 사용 중":"Basic analytics only"):(ko?"모든 분석 비활성화":"All analytics disabled"));
    const yes=panel.querySelector("#allow");yes.disabled=blocked();
    const choose=choice=>{
      if(choice==="allow"&&blocked())return;
      stop();
      consent={choice,at:Date.now()};
      if(choice!=="allow")clearState();
      const persisted=save(CONSENT,consent);
      if(choice==="allow"&&!persisted)consent={choice:"basic",at:Date.now()};
      expanded=false;draw();
      start();
    };
    yes.onclick=()=>choose("allow");panel.querySelector("#basic").onclick=()=>choose("basic");panel.querySelector("#deny").onclick=()=>choose("deny");
  };
  settings.onclick=()=>{expanded=true;draw()};
  if(typeof w.MutationObserver==="function")new w.MutationObserver(draw).observe(d.documentElement,{attributes:true,attributeFilter:["lang"]});
  w.addEventListener("storage",e=>{
    if(e.key===ownerKey){
      if(isOwner()){stop();clearState();ui.remove()}
      return;
    }
    if(e.key!==CONSENT&&e.key!==null)return;
    consent=load(CONSENT);
    stop();if(!permitted())clearState();start();
    draw();
  });
  draw();start();
})(window);
