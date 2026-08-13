
/* Robust UI handlers */
window.showPage = function(id, btn){
  document.querySelectorAll(".page").forEach(function(x){x.classList.remove("active")});
  var page=document.getElementById(id); if(page) page.classList.add("active");
  document.querySelectorAll("nav button").forEach(function(x){x.classList.remove("active")});
  if(btn) btn.classList.add("active");
  if(id==="dashboard" && typeof renderDashboard==="function") renderDashboard();
  if(id==="clients" && typeof renderClients==="function") renderClients();
  if(id==="messages" && typeof fillMessageClients==="function") fillMessageClients();
};

window.openClient = function(c,i){
  editing = (typeof i==="number") ? i : -1;
  var x=c||{};
  document.getElementById("modalTitle").textContent=editing<0?"Ajouter un client":"Modifier le client";
  document.getElementById("fName").value=x.name||"";
  document.getElementById("fContact").value=x.contact||"";
  document.getElementById("fType").value=x.type||"Abonnement";
  document.getElementById("fExpiry").value=x.expiry||"";
  document.getElementById("fHost").value=x.host||"";
  document.getElementById("fUser").value=x.username||"";
  document.getElementById("fPass").value=x.password||"";
  document.getElementById("fM3U").value=x.m3u||"";
  document.getElementById("fEPG").value=x.epg||"";
  document.getElementById("clientModal").style.display="flex";
};
window.closeClient=function(){document.getElementById("clientModal").style.display="none"};

window.copyField=function(id){
  var v=document.getElementById(id).value||"";
  copyText(v).then(function(ok){alert(ok?"Copié !":"Impossible de copier automatiquement.")});
};


function parseM3U(raw){
  raw=String(raw||"").trim().replace(/&amp;/gi,"&");
  if(!raw) throw new Error("Veuillez coller un lien M3U.");

  // Accept a direct Xtream get.php URL or a pasted M3U playlist containing one.
  let match=raw.match(/https?:\/\/[^\s"'<>]+/i);
  let urlText=match ? match[0].replace(/[),.;]+$/,"") : raw;

  let u;
  try { u=new URL(urlText); }
  catch(e){ throw new Error("Le lien M3U n'est pas valide."); }

  const get=(name)=>{
    for(const [k,v] of u.searchParams.entries()){
      if(k.toLowerCase()===name.toLowerCase()) return v;
    }
    return "";
  };

  const username=get("username");
  const password=get("password");

  if(!username || !password){
    throw new Error("Impossible de trouver username et password dans le lien M3U.");
  }

  const host=u.origin;
  const m3u=u.toString();
  const epg=host+"/xmltv.php?username="+encodeURIComponent(username)+"&password="+encodeURIComponent(password);

  return {host,username,password,m3u,epg};
}

window.convert=function(){
  var raw=document.getElementById("m3u").value.trim();
  var msg=document.getElementById("convMsg"), result=document.getElementById("convResult");
  if(!raw){msg.innerHTML='<div class="alert">Veuillez coller un lien M3U.</div>';return}
  try{
    converted=parseM3U(raw);
    document.getElementById("cHost").value=converted.host;
    document.getElementById("cUser").value=converted.username;
    document.getElementById("cPass").value=converted.password;
    document.getElementById("cM3U").value=converted.m3u;
    document.getElementById("cEPG").value=converted.epg;
    document.getElementById("cExpiry").value="Vérification…";
    document.getElementById("cType").value="Abonnement";
    result.style.display="block";
    msg.innerHTML='<div class="alert success">Informations extraites avec succès.</div>';
    if(typeof fetchExpiry==="function") fetchExpiry();
  }catch(e){
    result.style.display="none";
    msg.innerHTML='<div class="alert">'+(e.message||"Lien M3U invalide.")+'</div>';
  }
};

window.clearConv=function(){
  document.getElementById("m3u").value="";
  document.getElementById("convMsg").innerHTML="";
  document.getElementById("convResult").style.display="none";
  converted={};
};

window.copyMessagePreview=function(){
  var v=document.getElementById("messagePreview").value||"";
  copyText(v).then(function(ok){alert(ok?"Message copié !":"Impossible de copier automatiquement.")});
};

window.copyCustomerMessage=function(){
  var c={
    type:document.getElementById("cType").value,
    expiry:document.getElementById("cExpiry").value,
    host:document.getElementById("cHost").value,
    username:document.getElementById("cUser").value,
    password:document.getElementById("cPass").value,
    m3u:document.getElementById("cM3U").value,
    epg:document.getElementById("cEPG").value
  };
  copyText(makeMessage(c)).then(function(ok){alert(ok?"Message client copié !":"Impossible de copier automatiquement.")});
};

window.addConvertedClient=function(){
  if(!converted || !converted.host){alert("Faites d’abord une conversion.");return}
  var exp=document.getElementById("cExpiry").value;
  var c={
    name:"Nouveau client",contact:"",
    type:document.getElementById("cType").value,
    expiry:"",
    host:document.getElementById("cHost").value,
    username:document.getElementById("cUser").value,
    password:document.getElementById("cPass").value,
    m3u:document.getElementById("cM3U").value,
    epg:document.getElementById("cEPG").value
  };
  openClient(c,-1);
  if(/^\d{2}\/\d{2}\/\d{4}$/.test(exp)){
    var a=exp.split("/");
    document.getElementById("fExpiry").value=a[2]+"-"+a[1]+"-"+a[0];
  }
};
