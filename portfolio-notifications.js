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
  const pages={home:"Home",about:"About",experience:"Experience",projects:"Projects",education:"Education",awards:"Awards & Contribution",resume:"Resume","health-agent":"Health Agent","l10n-agent":"L10n Quality Agent"};
  const path=l.pathname.replace(/^\/sihunwang-portfolio\//,"").replace(/index\.html$/,"").replace(/\/$/,"");
  const page=pages[path||"home"]||"Portfolio";
  const projects={
    "proj-health":"Health Agent","proj-l10n":"L10n Quality Agent","proj-historycart":"HistoryCart / Personal Grocery Agent","proj-pipeline":"Data Automation Pipeline","proj-interview":"AI Pitch Coach","proj-lightweight-cnn":"Lightweight Neural Networks","proj-usage":"AI Usage Bar"
  };

  const ua=n.userAgent||"";
  const browser=/Instagram/i.test(ua)?"Instagram":/FBAN|FBAV/i.test(ua)?"Facebook":/NAVER\//i.test(ua)?"Naver":/Line\//i.test(ua)?"LINE":/OPR\//i.test(ua)?"Opera":/Edg\//i.test(ua)?"Edge":/KAKAOTALK/i.test(ua)?"KakaoTalk":/LinkedInApp/i.test(ua)?"LinkedIn":/SamsungBrowser/i.test(ua)?"Samsung Internet":/Firefox|FxiOS/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"Other";
  const os=/Android/i.test(ua)?"Android":/iPhone|iPad|iPod/i.test(ua)?"iOS":/Windows/i.test(ua)?"Windows":/Macintosh|Mac OS X/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Other";
  const device=n.userAgentData?.mobile||/Mobi|Android|iPhone|iPad/i.test(ua)?"Mobile":"Desktop";
  // Broad categories only; never concatenate into a stable device identifier.
  const primaryLanguage=()=>{const lang=String(n.language||"").split("-")[0].toLowerCase();return ["ko","en","ja","zh","es","fr","de","pt","it","ru","vi","id","th","ar","hi"].includes(lang)?lang:"Other/unknown"};
  const siteLanguage=()=>d.documentElement.lang==="ko"?"ko":"en";
  const parse=(s,base)=>{try{return new w.URL(s,base)}catch{return null}};

  const basicSource=()=>{
    const u=d.referrer?parse(d.referrer,l.href):null;
    if(!u)return "Direct or unavailable";
    if(u.origin===l.origin)return "Internal navigation";
    const host=u.hostname.toLowerCase();
    const channels={"linkedin.com":"LinkedIn","github.com":"GitHub","google.com":"Google","google.co.kr":"Google","naver.com":"Naver","daum.net":"Daum","bing.com":"Bing","chatgpt.com":"ChatGPT","wanted.co.kr":"Wanted","jumpit.saramin.co.kr":"Jumpit","saramin.co.kr":"Saramin","jobkorea.co.kr":"JobKorea"};
    for(const [domain,label] of Object.entries(channels))if(host===domain||host.endsWith("."+domain))return label;
    return "Other external site";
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
      if(p.startsWith("/sihunwang-skala/ai-pitch-coach")||p.startsWith("/sihunwang-skala/realtime-mock-interview"))return projects["proj-interview"];
      if(p.startsWith("/sihunwang-skala/historycart-deep-agent")||p.startsWith("/sihunwang-skala/grocery-agent-py"))return projects["proj-historycart"];
      if(p.startsWith("/sihunwang-skala/ai-usage-bar"))return projects["proj-usage"];
      if(p.startsWith("/sihunwang-skala/l10n-quality-agent"))return projects["proj-l10n"];
      if(p.startsWith("/sihunwang-skala/health-coach-multi-agent"))return projects["proj-health"];
    }
    return null;
  };

  const SESSION="portfolio:tab-session-v2", IDLE=30*60*1000, MAX_AGE=4*60*60*1000;
  const iso=t=>new Date(t).toISOString(), round=t=>Math.round(t*10)/10;
  const safeLabel=s=>String(s).slice(0,90);
  const nowMs=()=>w.performance?.now?.()??Date.now();
  const entryCampaign=()=>{
    const u=parse(l.href,l.href),get=k=>(u?.searchParams.get(k)||"").toLowerCase().trim();
    const val=get("utm_source").replace(/\.com$/,"");
    const sources=["linkedin","github","email","chatgpt","wanted","jumpit","saramin","jobkorea","direct","kakao","kakaotalk","naver","google","indeed","rocketpunch","remember","company_careers","referral"];
    const media=["email","social","messenger","job_board","career_site","referral","organic","direct","portfolio"];
    const campaigns=["recruitment","recruiting","job_application","interview","portfolio","career","resume","networking"];
    return {source:sources.includes(val)?val:"Unspecified",medium:media.includes(get("utm_medium"))?get("utm_medium"):"Unspecified",campaign:campaigns.includes(get("utm_campaign"))?get("utm_campaign"):"Unspecified"};
  };
  const fresh=()=>({version:4,id:w.crypto?.randomUUID?.()||null,start:Date.now(),last:Date.now(),seq:0,lastSent:0,entry:page,channel:basicSource(),utm:entryCampaign(),language:siteLanguage(),finalLanguage:siteLanguage(),languageSwitches:[],pages:{},sections:{},details:{},videos:{},links:{},resume:{views:0,seconds:0,clicks:0,requests:0},visibleSeconds:0,pageViews:0,projectClicks:0,trace:[]});
  let memorySession=null;
  const readSession=()=>{try{const x=JSON.parse(w.sessionStorage.getItem(SESSION)||"null");return x?.version===4?x:null}catch{return null}};
  const saveSession=x=>{memorySession=x;try{w.sessionStorage.setItem(SESSION,JSON.stringify(x))}catch{}};
  const clearSession=()=>{memorySession=null;try{w.sessionStorage.removeItem(SESSION)}catch{}};
  const getSession=()=>{
    if(!canTrack())return null;
    let x=memorySession||readSession(),now=Date.now();
    if(!x||now-x.last>=IDLE||now-x.start>=MAX_AGE)x=fresh();
    x.last=now;return x;
  };
  const transport=fields=>{
    if(isOwner())return false;
    try{
      void w.fetch(endpoint,{method:"POST",headers:{Accept:"application/json"},body:new w.URLSearchParams(fields),keepalive:true,credentials:"omit",referrerPolicy:"strict-origin-when-cross-origin"})
      .then(async response=>{if(!response.ok)throw Error("HTTP "+response.status);const result=await response.json();if(result.success!==true&&result.success!=="true")throw Error("FormSubmit rejected submission")})
      .catch(error=>console.warn("Portfolio notification failed:",error.message));
      return true;
    }catch(error){console.warn("Portfolio notification failed:",error.message);return false}
  };
  const row=(obj,key,initial)=>obj[key]||(obj[key]={...initial});
  let currentSessionId=null;
  const pageRow=x=>row(x.pages,page,{views:0,seconds:0,depth:0});
  const trace=(x,type,detail,extra="")=>{
    x.seq++;x.trace.push(iso(Date.now()).slice(11,19)+"Z | "+page+" | "+type+" | "+safeLabel(detail)+(extra?" | "+extra:""));
    if(x.trace.length>80)x.trace.shift();
  };
  const record=(type,detail,extra={})=>{
    if(!running||!canTrack())return false;
    const x=getSession();if(!x)return false;
    if(currentSessionId!==x.id||!x.pageViews){currentSessionId=x.id;if(type!=="Page view"){x.pageViews++;pageRow(x).views++;trace(x,"Page view",page)}}
    let note="";
    switch(type){
      case "Page view":x.pageViews++;pageRow(x).views++;break;
      case "Language switch":{
        const from=String(extra.from||"").toLowerCase()==="ko"?"KO":"EN";
        const to=String(extra.to||"").toLowerCase()==="ko"?"KO":"EN";
        if(from!==to){x.languageSwitches.push({from,to,at:iso(Date.now())});x.finalLanguage=to;note=from+" -> "+to;}
        break;
      }
      case "Page engagement":{const sec=Math.max(0,Number(extra.seconds)||0),p=pageRow(x);p.seconds=round(p.seconds+sec);x.visibleSeconds=round(x.visibleSeconds+sec);p.depth=Math.max(p.depth,extra.depth||0);note=sec+"s; "+p.depth+"% scroll";break}
      case "Section viewed":row(x.sections,detail,{views:0,seconds:0}).views++;break;
      case "Section engagement":{const sec=Math.max(0,Number(extra.seconds)||0),s=row(x.sections,detail,{views:0,seconds:0});s.seconds=round(s.seconds+sec);note=sec+"s";break}
      case "Project click":x.projectClicks++;x.links[detail]=(x.links[detail]||0)+1;break;
      case "Link click":x.links[detail]=(x.links[detail]||0)+1;break;
      case "Resume viewed":x.resume.views++;break;
      case "Resume engagement":{const sec=Math.max(0,Number(extra.seconds)||0);x.resume.seconds=round(x.resume.seconds+sec);note=sec+"s";break}
      case "Resume download click":x.resume.clicks++;break;
      case "Resume download requested":x.resume.requests++;break;
      case "Details expanded":row(x.details,detail,{expanded:0,collapsed:0}).expanded++;break;
      case "Details collapsed":row(x.details,detail,{expanded:0,collapsed:0}).collapsed++;break;
      case "Video played":row(x.videos,detail,{plays:0,seconds:0,coverage:0,duration:0,ended:0}).plays++;break;
      case "Video progress":{const v=row(x.videos,detail,{plays:0,seconds:0,coverage:0,duration:0,ended:0});v.seconds=round(v.seconds+Math.max(0,extra.seconds||0));v.coverage=Math.max(v.coverage,extra.coverage||0);v.duration=Math.max(v.duration,extra.duration||0);note=(extra.seconds||0)+"s foreground playback; "+v.coverage+"% coverage";break}
      case "Video ended":row(x.videos,detail,{plays:0,seconds:0,coverage:0,duration:0,ended:0}).ended++;break;
    }
    trace(x,type,detail,note);saveSession(x);return true;
  };
  let observedLanguage=siteLanguage();
  if(typeof w.MutationObserver==="function"){
    const languageObserver=new w.MutationObserver(()=>{
      const next=siteLanguage();
      if(next===observedLanguage)return;
      const previous=observedLanguage;
      observedLanguage=next;
      if(running&&canTrack())record("Language switch","Site language",{from:previous,to:next});
    });
    languageObserver.observe(d.documentElement,{attributes:true,attributeFilter:["lang"]});
  }
  const summary=()=>{
    if(!running||!canTrack())return;
    const x=memorySession||readSession();if(!x||x.seq<=x.lastSent)return;
    const lines=(obj,format)=>Object.entries(obj).map(([k,v])=>k+": "+format(v)).join("\n")||"None";
    const fields={_subject:"Portfolio | Session "+(x.id||iso(x.start)),_template:"table",event:"Session summary (cumulative)",mode:"Tab session, not a visitor ID",session_id:x.id||"Unavailable",started_at_utc:iso(x.start),last_activity_utc:iso(x.last),entry_page:x.entry,referring_channel:x.channel,utm_source:x.utm.source,utm_medium:x.utm.medium,utm_campaign:x.utm.campaign,device_type:device,operating_system:os,browser_or_app:browser,browser_language:primaryLanguage(),site_language_at_entry:x.language,language_switch_count:String(x.languageSwitches.length),language_switches:x.languageSwitches.map(v=>v.from+" -> "+v.to+" ("+v.at+")").join("\\n")||"None",final_site_language:x.finalLanguage||x.language,page_views:String(x.pageViews),visible_seconds_estimate:String(x.visibleSeconds),project_clicks:String(x.projectClicks),pages_and_scroll:lines(x.pages,p=>p.views+" views; "+p.seconds+"s visible; max scroll "+p.depth+"%"),section_engagement:lines(x.sections,s=>s.views+" views; "+s.seconds+"s visible"),resume:"Preview exposures "+x.resume.views+"; preview visible "+x.resume.seconds+"s; download clicks "+x.resume.clicks+"; requests "+x.resume.requests,details_interactions:lines(x.details,v=>v.expanded+" expanded; "+v.collapsed+" collapsed"),video_engagement:lines(x.videos,v=>v.plays+" plays; "+v.seconds+"s foreground playback; max unique coverage "+v.coverage+"%; duration "+v.duration+"s; ended "+v.ended),link_clicks:lines(x.links,v=>String(v)),event_count:String(x.seq),recent_events_utc:x.trace.join("\n"),note:"Cumulative snapshot, not a guaranteed final session. Display time does not prove reading; download requests do not prove completion."};
    if(transport(fields)){x.lastSent=x.seq;saveSession(x)}
  };
  const dedup=new Map();
  const allow=(key,ms)=>{const now=Date.now();if(now-(dedup.get(key)||0)<ms)return false;dedup.set(key,now);return true};
  const contributionLabels={flitto1:"Flitto",kdn1:"Korea Data Network",iea1:"UIUC IEA Lab",ta1:"Kyung Hee University TA",aibm1:"AI & BM Lab"};
  const onClick=e=>{
    if(!running||!canTrack()||!e.isTrusted||(e.type==="auxclick"&&e.button!==1)||(e.type==="click"&&e.button!==0))return;
    const s=e.target?.closest?.("summary");
    if(s&&e.type==="click"){
      const details=s.parentElement;
      if(details?.matches("details.ref-more, details.allres, [id^='proj-'] details")){
        const key=details.closest(".ref-resume-description")?.querySelector(".ref-brief")?.getAttribute("data-i18n");
        const label=contributionLabels[key]||projects[details.closest("[id^='proj-']")?.id]||(details.matches(".allres")?"Health Agent evaluation results":"Project details");
        const before=details.open;
        w.setTimeout(()=>{if(details.open!==before)record(details.open?"Details expanded":"Details collapsed",label)},0);
      }
    }
    const a=e.target?.closest?.("a[href]");if(!a)return;
    const u=parse(a.href,l.href);if(!u)return;
    if(u.origin===l.origin&&/\/Resume_Sihun_Wang(?:_KO)?\.pdf$/i.test(u.pathname)){
      if(allow("resume-click",1000))record("Resume download click","Resume PDF");
      if(e.type==="click"&&a.matches(".v2-resume-link,.header-resume-link,.side-resume-link")&&typeof d.querySelector("[data-resume-dialog]")?.showModal==="function")return;
      if(a.hasAttribute("download")&&allow("resume-request",1000))record("Resume download requested","Resume PDF");return;
    }
    const p=targetProject(a,u);
    if(p){if(allow("project:"+p,1500))record("Project click",p);return}
    let category=null;
    if(a.matches(".resume-document-link"))category="Resume reference";
    else if(u.protocol==="mailto:")category="Email contact";
    else if(u.hostname==="www.linkedin.com"||u.hostname==="linkedin.com")category="LinkedIn";
    else if(u.hostname==="github.com")category="GitHub";
    else if(u.origin===l.origin&&u.hash&&pages[u.hash.slice(1)])category="Section: "+pages[u.hash.slice(1)];
    if(category&&allow("link:"+category,1500))record("Link click",category);
  };
  const sectionNames={...pages,top:"Home",context:"Context","system-problem":"System problem",define:"Problem definition",decision:"Design decisions",build:"Implementation",approach:"Approach",architecture:"Architecture",evaluation:"Evaluation",results:"Results",product:"Product","product-more":"Product details",safety:"Safety",more:"Additional details","related-work":"Related projects",overview:"Overview",cases:"Cases"};
  const sectionActive=new Map(),sectionPresent=new Set(),sectionSeen=new Set();
  let observer=null,resumeObserver=null,resumeMutation=null,visibleStart=null,depth=0,resumeStart=null,resumeSeen=false,resumeInView=false;
  const resumeViewer=d.querySelector("[data-resume-viewer]");
  const videoStates=new Map();
  const onScroll=()=>{
    if(!running||!canTrack())return;
    const distance=Math.max(0,d.documentElement.scrollHeight-w.innerHeight);
    depth=Math.max(depth,distance>0?Math.min(100,Math.max(0,Math.round((w.scrollY||0)/distance*100))):0);
  };
  const finishSection=id=>{
    if(!sectionActive.has(id))return;
    const sec=round(Math.max(0,nowMs()-sectionActive.get(id))/1000);sectionActive.delete(id);
    const label=sectionNames[id]||projects[id];if(!label||sec<0.1)return;
    if(!sectionSeen.has(id)&&sec>=1){sectionSeen.add(id);record("Section viewed",label)}
    record("Section engagement",label,{seconds:sec});
  };
  const syncResume=()=>{
    const visible=running&&canTrack()&&d.visibilityState!=="hidden"&&resumeInView&&!!resumeViewer?.querySelector(".resume-document-page canvas,.resume-document-page img");
    if(visible&&resumeStart===null){resumeStart=nowMs();if(!resumeSeen){resumeSeen=true;record("Resume viewed","PDF preview")}}
    if(!visible&&resumeStart!==null){const sec=round(Math.max(0,nowMs()-resumeStart)/1000);resumeStart=null;if(sec>0)record("Resume engagement","PDF preview",{seconds:sec})}
  };
  const videoCoverage=v=>{
    let duration=Number(v.duration),played=0;
    if(!Number.isFinite(duration)||duration<=0)return {duration:0,coverage:0};
    try{for(let i=0;i<v.played.length;i++)played+=Math.max(0,v.played.end(i)-v.played.start(i))}catch{}
    return {duration:Math.round(duration),coverage:Math.max(0,Math.min(100,Math.round(played/duration*100)))};
  };
  const sampleVideo=(v,s)=>{
    let seconds=0;if(s.started!==null){seconds=round(Math.max(0,nowMs()-s.started)/1000);s.started=null}
    const {duration,coverage}=videoCoverage(v);
    if(s.hasPlayed&&(seconds>0||coverage!==s.coverage||duration!==s.duration)){record("Video progress",s.label,{seconds,coverage,duration});s.coverage=coverage;s.duration=duration}
  };
  const syncVideo=(v,s)=>{
    if(running&&canTrack()&&s.playing&&!v.paused&&!v.ended&&!v.seeking&&d.visibilityState!=="hidden"){if(s.started===null)s.started=nowMs()}
    else sampleVideo(v,s);
  };
  const bindVideos=()=>d.querySelectorAll("#proj-historycart video, #proj-interview video").forEach(v=>{
    if(videoStates.has(v))return;
    const s={label:v.closest("#proj-historycart")?"HistoryCart 6:03 Orchestration Demo":"AI Pitch Coach demo",playing:false,started:null,hasPlayed:false,coverage:0,duration:0};videoStates.set(v,s);
    v.addEventListener("play",()=>{if(!running||!canTrack())return;s.hasPlayed=true;record("Video played",s.label)});
    v.addEventListener("playing",()=>{if(!running||!canTrack())return;s.hasPlayed=true;s.playing=true;syncVideo(v,s)});
    for(const ev of ["pause","waiting","seeking","ended","emptied"])v.addEventListener(ev,()=>{s.playing=false;sampleVideo(v,s);if(ev==="ended"&&s.hasPlayed)record("Video ended",s.label)});
    v.addEventListener("seeked",()=>{if(!v.paused&&!v.ended&&v.readyState>=3){s.playing=true;syncVideo(v,s)}});
  });
  const checkpoint=()=>{
    if(!running||!canTrack())return;
    onScroll();
    if(visibleStart!==null){const sec=round(Math.max(0,nowMs()-visibleStart)/1000);visibleStart=null;record("Page engagement",page,{seconds:sec,depth})}
    else if(memorySession&&depth>pageRow(memorySession).depth)record("Page engagement",page,{seconds:0,depth});
    for(const id of [...sectionActive.keys()])finishSection(id);
    if(resumeStart!==null){const sec=round(Math.max(0,nowMs()-resumeStart)/1000);resumeStart=null;if(sec>0)record("Resume engagement","PDF preview",{seconds:sec})}
    for(const [v,s] of videoStates)sampleVideo(v,s);
  };
  const resumeClocks=()=>{
    if(!running||!canTrack()||d.visibilityState==="hidden")return;
    if(visibleStart===null)visibleStart=nowMs();
    for(const id of sectionPresent)if(!sectionActive.has(id))sectionActive.set(id,nowMs());
    syncResume();for(const [v,s] of videoStates)syncVideo(v,s);
  };
  let timer=null;
  const flush=()=>{if(!running||!canTrack())return;checkpoint();summary()};
  const visibility=()=>{
    if(d.visibilityState==="hidden")flush();else resumeClocks();
  };
  const stop=()=>{
    running=false;visibleStart=null;resumeStart=null;resumeSeen=false;resumeInView=false;
    observer?.disconnect();observer=null;resumeObserver?.disconnect();resumeObserver=null;resumeMutation?.disconnect();resumeMutation=null;
    if(timer!==null){w.clearInterval(timer);timer=null}
    sectionActive.clear();sectionPresent.clear();sectionSeen.clear();dedup.clear();
    for(const s of videoStates.values()){s.started=null;s.playing=false;s.hasPlayed=false;s.coverage=0;s.duration=0}
    clearSession();currentSessionId=null;
  };
  const start=()=>{
    if(running||!canTrack())return;
    running=true;depth=0;record("Page view",page);resumeClocks();bindVideos();
    if(!started){
      started=true;d.addEventListener("click",onClick,true);d.addEventListener("auxclick",onClick,true);d.addEventListener("visibilitychange",visibility);
      w.addEventListener("pagehide",flush);
      w.addEventListener("pageshow",e=>{if(e.persisted&&running&&canTrack()){memorySession=readSession()||memorySession;record("Page view",page);resumeClocks()}});
      w.addEventListener("scroll",onScroll,{passive:true});
    }
    if(typeof w.IntersectionObserver==="function"){
      observer=new w.IntersectionObserver(entries=>{
        for(const e of entries){const id=e.target.id;
          if(e.isIntersecting){sectionPresent.add(id);if(d.visibilityState!=="hidden"&&!sectionActive.has(id))sectionActive.set(id,nowMs())}
          else{sectionPresent.delete(id);finishSection(id)}
        }
      },{threshold:0,rootMargin:"-25% 0px -50% 0px"});
      d.querySelectorAll("section[id], [id^='proj-']").forEach(el=>{if(sectionNames[el.id]||projects[el.id])observer.observe(el)});
      if(resumeViewer){resumeObserver=new w.IntersectionObserver(entries=>{resumeInView=entries.some(e=>e.isIntersecting&&e.intersectionRect.height>=24);syncResume()},{threshold:[0,0.01,0.1]});resumeObserver.observe(resumeViewer);
        if(typeof w.MutationObserver==="function"){resumeMutation=new w.MutationObserver(syncResume);resumeMutation.observe(resumeViewer,{childList:true,subtree:true})}
      }
    }
    timer=w.setInterval(()=>{if(running&&canTrack()&&d.visibilityState!=="hidden"){checkpoint();resumeClocks()}},15000);
  };
  w.__portfolioAnalytics={resumeDownload(name,role){
    if(isOwner())return;
    if(basicPermitted())record("Resume download requested","Resume PDF");
    const fields={};if(name)fields.name=String(name).slice(0,150);if(role)fields.role=String(role).slice(0,150);
    if(Object.keys(fields).length)transport({_subject:"Portfolio | Resume details voluntarily shared",_template:"table",event:"Resume details shared",...fields});
  }};
  w.addEventListener("storage",e=>{
    if((e.key===ownerKey||e.key===null)&&isOwner()){stop();return}
    if(e.key!==CONSENT&&e.key!==null)return;denied=readDenied();if(!canTrack())stop();else start();
  });
  if(!canTrack())clearSession();
  // Inline footer only; no consent popup.
  const footer=d.querySelector(".v2-footer");
  if(footer){
    const details=d.createElement("details"),summary=d.createElement("summary"),notice=d.createElement("p"),button=d.createElement("button");
    summary.textContent="Privacy / 개인정보";
    notice.style.maxWidth="38rem";notice.style.fontSize="0.85rem";notice.style.whiteSpace="normal";
    button.type="button";
    const draw=()=>{
      const ko=siteLanguage()==="ko";
      notice.textContent=ko?"포트폴리오 개선을 위해 무작위 탭 세션 ID, 페이지 및 섹션 열람, 스크롤 깊이, 영상 재생, 이력서 표시 시간 및 다운로드 요청, 상세 보기 조작, 클릭, 대략적인 기기 및 유입 정보를 FormSubmit을 통해 소유자의 이메일로 전송합니다. 세션은 30분 비활동 또는 최대 4시간 후 갱신되며 재방문 추적용 ID, 쿠키, 지문 식별은 사용하지 않습니다. FormSubmit은 통신 과정에서 IP 등 네트워크 정보를 처리할 수 있고 이메일 기록은 별도로 남습니다. 아래에서 분석을 끌 수 있습니다.":"To improve this portfolio, a random tab-session ID, page and section views, scroll depth, video playback, resume preview exposure and download requests, detail toggles, clicks, visible time, and broad device and referral categories are emailed to the owner via FormSubmit. Sessions rotate after 30 minutes of inactivity or 4 hours; no persistent visitor ID, cookies or fingerprinting. FormSubmit may process network information including IP; emails may be retained separately. You may disable analytics below.";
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
