const cfg = window.ASTRION_CONFIG || {};
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.startsWith("YOUR_") &&
                   cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");
const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
const grid = document.getElementById("episodeGrid");
const status = document.getElementById("episodeStatus");
document.getElementById("year").textContent = new Date().getFullYear();

const demoEpisodes = [
 {id:"demo-1",episode_number:1,title:"The Beginning",saga:"Saga 01",arc:"The Rise of the Abyss",description:"Every legend begins somewhere. Enter the world of ASTRION.",cover_url:"",pages:[]},
 {id:"demo-2",episode_number:2,title:"A World Beyond",saga:"Saga 01",arc:"The Rise of the Abyss",description:"The universe is wider than anyone imagined.",cover_url:"",pages:[]},
 {id:"demo-3",episode_number:3,title:"Echoes of Destiny",saga:"Saga 01",arc:"The Rise of the Abyss",description:"A new mystery begins to take shape.",cover_url:"",pages:[]}
];

function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderEpisodes(items){
  if(!items.length){grid.innerHTML='<div class="loading-card">No published episodes yet. The first chapter is coming soon.</div>';return;}
  grid.innerHTML=items.map(ep=>`
    <article class="episode-card" data-id="${escapeHTML(ep.id)}">
      <div class="episode-cover">${ep.cover_url?`<img src="${escapeHTML(ep.cover_url)}" alt="${escapeHTML(ep.title)} cover">`:'<div class="cover-placeholder">A.</div>'}
        <span class="episode-tag">EPISODE ${String(ep.episode_number).padStart(2,"0")}</span></div>
      <div class="episode-body"><div class="episode-meta">${escapeHTML(ep.saga||"ASTRION")} / ${escapeHTML(ep.arc||"")}</div>
        <h3>${escapeHTML(ep.title)}</h3><p>${escapeHTML(ep.description||"Read the latest chapter from the ASTRION universe.")}</p>
        <div class="episode-open"><span>READ EPISODE</span><span>OPEN ↗</span></div></div>
    </article>`).join("");
  grid.querySelectorAll(".episode-card").forEach(card=>card.addEventListener("click",()=>openEpisode(card.dataset.id,items)));
}
async function loadEpisodes(){
  if(!db){renderEpisodes(demoEpisodes);status.textContent="Preview mode: connect Supabase to publish and display your real episodes.";return;}
  const {data,error}=await db.from("episodes").select("id,episode_number,title,saga,arc,description,cover_url").eq("is_published",true).order("episode_number",{ascending:true});
  if(error){renderEpisodes(demoEpisodes);status.textContent="Could not load episodes. Check your Supabase setup and database policies.";console.error(error);return;}
  renderEpisodes(data||[]);
}
const reader=document.getElementById("reader");
let currentPages=[],pageIndex=0;
function showPage(){
 const target=document.getElementById("readerPages");
 target.innerHTML=currentPages.length?`<img src="${escapeHTML(currentPages[pageIndex].image_url)}" alt="Comic page ${pageIndex+1}">`:'<p class="status-note">No comic pages have been uploaded for this episode yet.</p>';
 document.getElementById("pageCounter").textContent=`PAGE ${currentPages.length?pageIndex+1:0} / ${currentPages.length}`;
 document.getElementById("prevPage").disabled=pageIndex<=0;
 document.getElementById("nextPage").disabled=pageIndex>=currentPages.length-1;
}
async function openEpisode(id,items){
 const ep=items.find(x=>x.id===id);if(!ep)return;
 document.getElementById("readerTitle").textContent=`EP ${String(ep.episode_number).padStart(2,"0")} — ${ep.title}`;
 document.getElementById("readerInfo").textContent=[ep.saga,ep.arc].filter(Boolean).join(" · ")+(ep.description?` — ${ep.description}`:"");
 currentPages=ep.pages||[];pageIndex=0;
 if(db && !String(id).startsWith("demo")){
   const {data,error}=await db.from("episode_pages").select("page_number,image_url").eq("episode_id",id).order("page_number",{ascending:true});
   if(!error)currentPages=data||[];
 }
 showPage();reader.classList.add("open");reader.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";
}
function closeReader(){reader.classList.remove("open");reader.setAttribute("aria-hidden","true");document.body.style.overflow="";}
document.getElementById("closeReader").addEventListener("click",closeReader);
document.getElementById("prevPage").addEventListener("click",()=>{if(pageIndex>0){pageIndex--;showPage();}});
document.getElementById("nextPage").addEventListener("click",()=>{if(pageIndex<currentPages.length-1){pageIndex++;showPage();}});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeReader();if(reader.classList.contains("open")&&e.key==="ArrowRight"&&pageIndex<currentPages.length-1){pageIndex++;showPage();}if(reader.classList.contains("open")&&e.key==="ArrowLeft"&&pageIndex>0){pageIndex--;showPage();}});
document.getElementById("menuToggle").addEventListener("click",()=>{const nav=document.querySelector(".desktop-nav");nav.style.display=nav.style.display==="flex"?"none":"flex";nav.style.position="absolute";nav.style.top="65px";nav.style.left="0";nav.style.right="0";nav.style.padding="22px";nav.style.background="#101521";nav.style.flexDirection="column";});
loadEpisodes();