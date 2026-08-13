
document.addEventListener("DOMContentLoaded",()=>{
  const btn=document.getElementById("copyMessageBtn");
  if(btn)btn.addEventListener("click",()=>window.copyMessagePreview());
  const m3u=document.getElementById("copyM3UBtn");
  if(m3u)m3u.addEventListener("click",()=>window.copySelectedM3U());
  const epg=document.getElementById("copyEPGBtn");
  if(epg)epg.addEventListener("click",()=>window.copySelectedEPG());
});
