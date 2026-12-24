(() => {
  "use strict";
  const cfg = window.ASTRION_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !String(cfg.SUPABASE_URL).startsWith("YOUR_") &&
    cfg.SUPABASE_ANON_KEY && !String(cfg.SUPABASE_ANON_KEY).startsWith("YOUR_");
  const db = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  const grid = $("episodeGrid"), status = $("episodeStatus"), reader = $("reader");
  $("year").textContent = new Date().getFullYear();

  const demoEpisodes = [
    {id:"demo-1",episode_number:1,title:"The Beginning",saga:"Saga 01",arc:"The Rise of the Abyss",description:"Every legend begins somewhere. Enter the world of ASTRION.",cover_url:"",pages:[]},
    {id:"demo-2",episode_number:2,title:"A World Beyond",saga:"Saga 01",arc:"The Rise of the Abyss",description:"The universe is wider than anyone imagined.",cover_url:"",pages:[]},
    {id:"demo-3",episode_number:3,title:"Echoes of Destiny",saga:"Saga 01",arc:"The Rise of the Abyss",description:"A new mystery begins to take shape.",cover_url:"",pages:[]}
  ];
  let episodes = [], currentPages = [], pageIndex = 0, mode = localStorage.getItem("astrion-reader-mode") || "vertical";

  function safe(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function toast(message){const t=$("toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300);}
  function render(items){
    $("episodeCount").textContent = `${items.length} ${items.length===1?"EPISODE":"EPISODES"}`;
    if(!items.length){grid.innerHTML='<div class="loading-card">No published episodes yet. Check back soon.</div>';return;}
    grid.innerHTML = items.map(ep=>`
      <article class="episode-card" data-id="${safe(ep.id)}" tabindex="0" role="button" aria-label="Read ${safe(ep.title)}">
        <div class="episode-cover">${ep.cover_url?`<img loading="lazy" src="${safe(ep.cover_url)}" alt="${safe(ep.title)} cover">`:'<div class="cover-placeholder">A.</div>'}
          <span class="episode-tag">EP ${String(ep.episode_number).padStart(2,"0")}</span></div>
        <div class="episode-body"><div class="episode-meta">${safe(ep.saga||"ASTRION")} · ${safe(ep.arc||"")}</div>
          <h3>${safe(ep.title)}</h3><p>${safe(ep.description||"Read the latest chapter from the ASTRION universe.")}</p>
          <div class="episode-open"><span>READ EPISODE</span><span>OPEN ↗</span></div></div>
      </article>`).join("");
    grid.querySelectorAll(".episode-card").forEach(card=>{
      const open=()=>openEpisode(card.dataset.id);
      card.addEventListener("click",open);
      card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
    });
  }
  function filterEpisodes(){
    const q=$("episodeSearch").value.trim().toLowerCase();
    render(episodes.filter(ep=>[ep.title,ep.saga,ep.arc,ep.description].join(" ").toLowerCase().includes(q)));
  }
  async function loadEpisodes(){
    if(!db){episodes=demoEpisodes;render(episodes);status.textContent="Preview mode. Connect your Supabase project in config.js to show published episodes.";return;}
    const {data,error}=await db.from("episodes").select("id,episode_number,title,saga,arc,description,cover_url").eq("is_published",true).order("episode_number",{ascending:true});
    if(error){episodes=demoEpisodes;render(episodes);status.textContent="Could not load published episodes. Check the Supabase connection and public database policies.";console.error(error);return;}
    episodes=data||[];render(episodes);
  }

  function setMode(next){
    mode=next;localStorage.setItem("astrion-reader-mode",mode);
    $("verticalMode").classList.toggle("active",mode==="vertical");
    $("pageMode").classList.toggle("active",mode==="page");
    $("readerPages").classList.toggle("page-mode",mode==="page");
    $("readerFooter").style.display=mode==="vertical"?"none":"flex";
    $("readerMore").textContent=mode==="vertical"?"⋯":"⋯";
    if(mode==="vertical")$("readerContent").scrollTop=0;
    else renderPageMode();
  }
  function renderPageMode(){
    const pages=$("readerPages");
    if(!currentPages.length){pages.innerHTML='<div class="reader-empty">No comic pages have been uploaded for this episode yet.</div>';return;}
    const page=currentPages[pageIndex];
    pages.innerHTML=`<img src="${safe(page.image_url)}" alt="Comic page ${pageIndex+1}" draggable="false">`;
    $("pageCounter").textContent=`PAGE ${pageIndex+1} / ${currentPages.length}`;
    $("prevPage").disabled=pageIndex<=0;$("nextPage").disabled=pageIndex>=currentPages.length-1;
  }
  function renderVertical(){
    const pages=$("readerPages");pages.classList.remove("page-mode");
    if(!currentPages.length){pages.innerHTML='<div class="reader-empty">No comic pages have been uploaded for this episode yet.</div>';return;}
    pages.innerHTML=currentPages.map((p,i)=>`<img loading="${i<2?"eager":"lazy"}" src="${safe(p.image_url)}" alt="Comic page ${i+1}" draggable="false">`).join("");
    $("readerContent").scrollTop=0;
  }
  function stepPage(delta){
    const next=pageIndex+delta;if(next<0||next>=currentPages.length)return;
    pageIndex=next;renderPageMode();
  }
  async function openEpisode(id){
    const ep=episodes.find(x=>String(x.id)===String(id));if(!ep)return;
    $("readerTitle").textContent=`EP ${String(ep.episode_number).padStart(2,"0")} — ${ep.title}`;
    $("readerInfo").textContent=[ep.saga,ep.arc,ep.description].filter(Boolean).join(" · ");
    currentPages=ep.pages||[];pageIndex=0;
    if(db&&!String(id).startsWith("demo")){
      const {data,error}=await db.from("episode_pages").select("page_number,image_url").eq("episode_id",id).order("page_number",{ascending:true});
      if(error)toast("Couldn't load comic pages.");else currentPages=data||[];
    }
    reader.classList.add("open");reader.setAttribute("aria-hidden","false");document.body.classList.add("reader-open");
    setMode(mode);
    if(mode==="vertical")renderVertical();else renderPageMode();
  }
  function closeReader(){reader.classList.remove("open");reader.setAttribute("aria-hidden","true");document.body.classList.remove("reader-open");}
  $("closeReader").addEventListener("click",closeReader);
  $("verticalMode").addEventListener("click",()=>{setMode("vertical");renderVertical();});
  $("pageMode").addEventListener("click",()=>{setMode("page");renderPageMode();});
  $("prevPage").addEventListener("click",()=>stepPage(-1));
  $("nextPage").addEventListener("click",()=>stepPage(1));
  $("fullscreenButton").addEventListener("click",async()=>{
    try{if(!document.fullscreenElement)await reader.requestFullscreen();else await document.exitFullscreen();}
    catch(_){toast("Fullscreen isn't available in this browser.");}
  });
  $("readerMore").addEventListener("click",()=>toast("Choose Vertical or Page by page to change reading style."));
  $("episodeSearch").addEventListener("input",filterEpisodes);
  $("searchToggle").addEventListener("click",()=>{$("episodeSearch").focus();$("searchBox").scrollIntoView({behavior:"smooth",block:"center"});});
  document.querySelectorAll(".nav-item").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));a.classList.add("active");}));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&reader.classList.contains("open"))closeReader();
    if(reader.classList.contains("open")&&mode==="page"&&e.key==="ArrowRight")stepPage(1);
    if(reader.classList.contains("open")&&mode==="page"&&e.key==="ArrowLeft")stepPage(-1);
  });
  let touchStartX=0;
  $("readerContent").addEventListener("touchstart",e=>{touchStartX=e.changedTouches[0].screenX;},{passive:true});
  $("readerContent").addEventListener("touchend",e=>{
    if(mode!=="page")return;
    const dx=e.changedTouches[0].screenX-touchStartX;
    if(Math.abs(dx)>55)stepPage(dx<0?1:-1);
  },{passive:true});
  loadEpisodes();
})();
