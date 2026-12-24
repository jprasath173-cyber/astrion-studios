const cfg=window.ASTRION_CONFIG||{};
const configured=cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.startsWith("YOUR_")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");
const client=configured?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id);
function message(id,text){$(id).textContent=text;$(id).classList.remove("hidden");}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
if(!client){message("loginMessage","Setup required: add your Supabase project URL and anon key to config.js, then refresh.");}
$("loginBtn").addEventListener("click",async()=>{
 if(!client)return;
 const {error}=await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){message("loginMessage",error.message);return;} await checkSession();
});
$("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();$("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");});
async function checkSession(){
 if(!client)return;
 const {data:{session}}=await client.auth.getSession();
 if(!session){$("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");return;}
 // RLS-protected query confirms that this account is an approved administrator.
 const {data,error}=await client.from("admin_users").select("user_id").eq("user_id",session.user.id).maybeSingle();
 if(error||!data){await client.auth.signOut();message("loginMessage","This account is not approved as a studio administrator. Add its user ID to the admin_users table in Supabase.");return;}
 $("loginPanel").classList.add("hidden");$("dashboard").classList.remove("hidden");loadAdminEpisodes();
}
async function uploadFile(file,path){
 const {error}=await client.storage.from("astrion-media").upload(path,file,{upsert:false,contentType:file.type});
 if(error)throw error;
 const {data}=client.storage.from("astrion-media").getPublicUrl(path);
 return data.publicUrl;
}
$("episodeForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!client)return;
 const pageFiles=[...$("pages").files];if(!pageFiles.length){message("uploadMessage","Please select your comic pages.");return;}
 const btn=$("publishBtn");btn.disabled=true;btn.textContent="Uploading…";
 try{
  const number=Number($("episodeNumber").value);
  const {data:existing}=await client.from("episodes").select("id").eq("episode_number",number).maybeSingle();
  if(existing)throw new Error("That episode number already exists. Choose a different number.");
  let coverUrl=null;
  if($("cover").files[0])coverUrl=await uploadFile($("cover").files[0],`covers/ep-${number}-${Date.now()}`);
  const {data:ep,error:insertError}=await client.from("episodes").insert({
   episode_number:number,title:$("title").value.trim(),saga:$("saga").value.trim(),arc:$("arc").value.trim(),
   description:$("description").value.trim(),cover_url:coverUrl,is_published:$("publish").checked
  }).select().single();
  if(insertError)throw insertError;
  const pageRows=[];
  for(let i=0;i<pageFiles.length;i++){
   message("uploadMessage",`Uploading comic page ${i+1} of ${pageFiles.length}…`);
   const url=await uploadFile(pageFiles[i],`episodes/${ep.id}/page-${String(i+1).padStart(3,"0")}-${Date.now()}`);
   pageRows.push({episode_id:ep.id,page_number:i+1,image_url:url});
  }
  const {error:pagesError}=await client.from("episode_pages").insert(pageRows);
  if(pagesError)throw pagesError;
  message("uploadMessage",`Success! Episode ${number} has been uploaded${$("publish").checked?" and published":" as a draft"}.`);
  $("episodeForm").reset();await loadAdminEpisodes();
 }catch(err){message("uploadMessage",`Upload failed: ${err.message||err}. If the episode was created before the failure, check the episode list before retrying.`);console.error(err);}
 finally{btn.disabled=false;btn.textContent="Upload episode & publish →";}
});
async function loadAdminEpisodes(){
 const {data,error}=await client.from("episodes").select("id,episode_number,title,is_published").order("episode_number");
 if(error){$("episodeList").textContent=error.message;return;}
 $("episodeList").innerHTML=data.length?data.map(ep=>`<div class="episode-row"><span><b>EP ${ep.episode_number}</b> — ${safe(ep.title)} <small style="color:#a99aff">${ep.is_published?"PUBLISHED":"DRAFT"}</small></span><button class="danger" data-id="${ep.id}">Delete</button></div>`).join(""):"No episodes uploaded yet.";
 $("episodeList").querySelectorAll("button[data-id]").forEach(b=>b.addEventListener("click",async()=>{
  if(!confirm("Delete this episode and its page records? Uploaded image files may need to be removed separately from Supabase Storage."))return;
  const {error}=await client.from("episodes").delete().eq("id",b.dataset.id);
  if(error)alert(error.message);else loadAdminEpisodes();
 }));
}
if(client)client.auth.onAuthStateChange(()=>checkSession());
if(client)checkSession();