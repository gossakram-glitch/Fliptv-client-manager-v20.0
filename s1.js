
let clients=JSON.parse(localStorage.getItem("cm_clients")||"[]"), editing=-1, converted={};

function save(){localStorage.setItem("cm_clients",JSON.stringify(clients))}
function showPage(id,btn){document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));document.getElementById(id).classList.add("active");document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));btn.classList.add("active");if(id==="dashboard")renderDashboard();if(id==="clients")renderClients();if(id==="messages")fillMessageClients()}
function daysLeft(date){return (new Date(date+"T23:59:59")-new Date())/86400000}
function status(c){let d=daysLeft(c.expiry);return d<0?"expired":d<=7?"soon":"active"}
function frDate(x){if(!x)return "—";let [y,m,d]=x.split("-");return `${d}/${m}/${y}`}
function esc(x){return String(x||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function renderDashboard(){let a=clients.filter(c=>status(c)=="active").length,s=clients.filter(c=>status(c)=="soon").length,e=clients.filter(c=>status(c)=="expired").length;document.getElementById("sActive").textContent=a;document.getElementById("sSoon").textContent=s;document.getElementById("sExpired").textContent=e;document.getElementById("sTotal").textContent=clients.length;let list=clients.filter(c=>daysLeft(c.expiry)>=0&&daysLeft(c.expiry)<=7).sort((a,b)=>a.expiry.localeCompare(b.expiry));document.getElementById("upcoming").innerHTML=list.length?`<table><tr><th>Client</th><th>Expiration</th><th>Jours restants</th></tr>${list.map(c=>`<tr><td>${esc(c.name)}</td><td>${frDate(c.expiry)}</td><td>${Math.ceil(daysLeft(c.expiry))}</td></tr>`).join("")}</table>`:"<p class='muted'>Aucune expiration dans les 7 prochains jours.</p>"}
function renderClients(){let q=(document.getElementById("search").value||"").toLowerCase();let list=clients.map((c,i)=>({...c,i})).filter(c=>(c.name+" "+c.contact).toLowerCase().includes(q));document.getElementById("clientRows").innerHTML=list.map(c=>{let s=status(c),lab=s==="active"?"Actif":s==="soon"?"Expire bientôt":"Expiré";return `<tr><td>${esc(c.name)}</td><td>${esc(c.contact||"—")}</td><td>${esc(c.type)}</td><td>${frDate(c.expiry)}</td><td><span class="badge ${s}">${lab}</span></td><td><button class="action" onclick="selectMessage(${c.i})">📋</button> <button class="action" onclick="editClient(${c.i})">✏️</button> <button class="action" onclick="deleteClient(${c.i})">🗑️</button></td></tr>`}).join("")}
function openClient(c=null,i=-1){editing=i;document.getElementById("modalTitle").textContent=i<0?"Ajouter un client":"Modifier le client";let x=c||{};document.getElementById('fName').value=x.name||"";document.getElementById('fContact').value=x.contact||"";document.getElementById('fType').value=x.type||"Abonnement";document.getElementById('fExpiry').value=x.expiry||"";document.getElementById('fHost').value=x.host||"";document.getElementById('fUser').value=x.username||"";document.getElementById('fPass').value=x.password||"";document.getElementById('fM3U').value=x.m3u||"";document.getElementById('fEPG').value=x.epg||"";document.getElementById('clientModal').style.display="flex"}
function closeClient(){document.getElementById('clientModal').style.display="none"}
function saveClient(){let c={name:document.getElementById('fName').value.trim(),contact:document.getElementById('fContact').value.trim(),type:document.getElementById('fType').value,expiry:document.getElementById('fExpiry').value,host:document.getElementById('fHost').value.trim(),username:document.getElementById('fUser').value.trim(),password:document.getElementById('fPass').value,m3u:document.getElementById('fM3U').value.trim(),epg:document.getElementById('fEPG').value.trim()};if(!c.name||!c.expiry)return alert("Nom et date d’expiration obligatoires.");if(editing<0)clients.push(c);else clients[editing]=c;save();closeClient();renderClients();renderDashboard();fillMessageClients()}
function editClient(i){openClient(clients[i],i)}
function deleteClient(i){if(confirm("Supprimer ce client ?")){clients.splice(i,1);save();renderClients();renderDashboard();fillMessageClients()}}
function makeMessage(c){return `🎉 MERCI POUR VOTRE ACHAT !

Bonjour 👋

📺 ${c.type==="Essai"?"VOTRE PÉRIODE D’ESSAI":"VOTRE ABONNEMENT"}
━━━━━━━━━━━━━━━━━━━━
📅 Date d’expiration : ${frDate(c.expiry)}

🔐 INFORMATIONS DE CONNEXION
━━━━━━━━━━━━━━━━━━━━
🌐 Host / API / URL : ${c.host||"—"}
👤 Identifiant : ${c.username||"—"}
🔑 Mot de passe : ${c.password||"—"}

🔗 LIENS
━━━━━━━━━━━━━━━━━━━━
📡 Lien M3U : ${c.m3u||"—"}
📰 Lien EPG : ${c.epg||"—"}

💬 Merci pour votre confiance.
Notre support est à votre disposition pour vous aider avec l’installation.

📞 Support disponible 24h/24 et 7j/7. 🚀`}
function fillMessageClients(){document.getElementById('messageClient').innerHTML='<option value="">Choisir un client…</option>'+clients.map((c,i)=>`<option value="${i}">${esc(c.name)}</option>`).join("");messagePreview()}
function selectMessage(i){showPage("messages",document.querySelectorAll("nav button")[3]);messageClient.value=i;previewMessage()}
function previewMessage(){document.getElementById('messagePreview').value=messageClient.value===""?"":makeMessage(clients[Number(messageClient.value)])}
async function copyText(text){
  const value=String(text||"");
  if(!value){showToast("⚠️ Rien à copier");return false}
  // Electron: use native clipboard through the main process.
  try{
    if(window.clientManager && typeof window.clientManager.copyText==="function"){
      const ok=await window.clientManager.copyText(value);
      if(ok){showToast("✓ Copié dans le presse-papiers !");return true}
    }
  }catch(e){}
  // Browser fallback.
  try{
    if(navigator.clipboard && window.isSecureContext){
      await navigator.clipboard.writeText(value);
      showToast("✓ Copié dans le presse-papiers !");
      return true;
    }
  }catch(e){}
  try{
    const ta=document.createElement("textarea");
    ta.value=value;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.left="-9999px";
    document.body.appendChild(ta);ta.focus();ta.select();
    const ok=document.execCommand("copy");ta.remove();
    if(ok)showToast("✓ Copié dans le presse-papiers !");
    return ok;
  }catch(e){return false}
}
function showToast(text){
  let t=document.getElementById("toast");
  if(!t){t=document.createElement("div");t.id="toast";t.className="toast";document.body.appendChild(t)}
  t.textContent=text;t.classList.add("show");clearTimeout(window.__toastTimer);
  window.__toastTimer=setTimeout(()=>t.classList.remove("show"),1800);
}
async function copyMessagePreview(){
  const el=document.getElementById("messagePreview");
  const ok=await copyText(el?el.value:"");
  if(!ok) alert("La copie a échoué. Essayez de sélectionner le texte manuellement.");
}
async function copyField(id){
  const el=document.getElementById(id);const ok=await copyText(el?el.value:"");
  if(!ok) alert("La copie a échoué.");
}
function goDashboard(){
  const b=[...document.querySelectorAll("nav button")].find(x=>/Dashboard/i.test(x.textContent));
  showPage("dashboard",b);
}
function updateMessageHeader(){
  const s=document.getElementById("messageClient"), idx=s?s.value:"";
  if(idx===""){
    document.getElementById("msgName").textContent="Sélectionnez un client";
    document.getElementById("msgContact").textContent="Choisissez un client pour générer le message";
    document.getElementById("msgAvatar").textContent="CL";
    document.getElementById("msgMeta").innerHTML="Expiration : —<br>Type : —<br>Statut : —";
    return;
  }
  const c=clients[Number(idx)];if(!c)return;
  document.getElementById("msgName").textContent=c.name||"Client";
  document.getElementById("msgContact").textContent=c.contact||"Contact non renseigné";
  document.getElementById("msgAvatar").textContent=(c.name||"CL").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
  const st=status(c), label=st==="expired"?"Expiré":st==="soon"?"Expire bientôt":"Actif";
  document.getElementById("msgMeta").innerHTML="Expiration : <b style='color:#ffd16d'>"+frDate(c.expiry)+"</b><br>Type : "+esc(c.type||"Abonnement")+"<br>Statut : <b style='color:#55e6a6'>"+label+"</b>";
}
async function copySelectedM3U(){
  const s=document.getElementById("messageClient");if(!s||s.value===""){showToast("⚠️ Sélectionnez un client");return}
  const c=clients[Number(s.value)];await copyText(c&&c.m3u||"");
}
async function copySelectedEPG(){
  const s=document.getElementById("messageClient");if(!s||s.value===""){showToast("⚠️ Sélectionnez un client");return}
  const c=clients[Number(s.value)];await copyText(c&&c.epg||"");
}
function customizeMessage(){
  const e=document.getElementById("messagePreview");if(!e)return;
  e.readOnly=false;e.focus();showToast("✏️ Message modifiable");
}
function sendEmail(){
  const s=document.getElementById("messageClient");if(!s||s.value===""){showToast("⚠️ Sélectionnez un client");return}
  const c=clients[Number(s.value)];const body=document.getElementById("messagePreview").value||"";
  const to=c&&c.contact?c.contact:"";
  if(to && /@/.test(to)) location.href="mailto:"+encodeURIComponent(to)+"?subject="+encodeURIComponent("Vos informations de connexion")+"&body="+encodeURIComponent(body);
  else showToast("⚠️ Ajoutez un email au contact du client");
}

async function fetchExpiry(){
  try{
    const u=converted.host+"/player_api.php?username="+encodeURIComponent(converted.username)+"&password="+encodeURIComponent(converted.password);
    const r=await fetch(u,{cache:"no-store"});
    if(!r.ok) throw Error("Serveur inaccessible");
    const d=await r.json();
    const info=d && d.user_info ? d.user_info : {};
    const ts=Number(info.exp_date);

    if(!ts || !isFinite(ts)){
      document.getElementById("cExpiry").value="Indisponible";
      document.getElementById("cType").value="Abonnement";
      return;
    }

    const left=(ts-Date.now()/1000)/86400;
    document.getElementById("cExpiry").value=new Date(ts*1000).toLocaleDateString("fr-FR");
    document.getElementById("cType").value=left<=1.5 ? "Essai" : "Abonnement";
  }catch(e){
    document.getElementById("cExpiry").value="Non vérifiable";
    document.getElementById("cType").value="Abonnement";
  }
}

try{let u=converted.host+"/player_api.php?username="+encodeURIComponent(converted.username)+"&password="+encodeURIComponent(converted.password);let r=await fetch(u);let d=await r.json(),ts=Number(d?.user_info?.exp_date);if(!ts){document.getElementById('cExpiry').value="Illimité";document.getElementById('cType').value="Abonnement";return}let left=(ts-Date.now()/1000)/86400;document.getElementById('cExpiry').value=new Date(ts*1000).toLocaleDateString("fr-FR");document.getElementById('cType').value=left<=1.5?"Essai":"Abonnement"}catch(e){document.getElementById('cExpiry').value="Indisponible";document.getElementById('cType').value="Abonnement"}}
function addConvertedClient(){if(!converted.host)return alert("Faites d’abord une conversion.");let c={name:"Nouveau client",contact:"",type:document.getElementById('cType').value,expiry:"",host:document.getElementById('cHost').value,username:document.getElementById('cUser').value,password:document.getElementById('cPass').value,m3u:document.getElementById('cM3U').value,epg:document.getElementById('cEPG').value};openClient(c,-1);if(document.getElementById('cExpiry').value.match(/^\d{2}\/\d{2}\/\d{4}$/)){let [d,m,y]=document.getElementById('cExpiry').value.split("/");document.getElementById('fExpiry').value=`${y}-${m}-${d}`}}
function copyCustomerMessage(){let c={type:document.getElementById('cType').value,expiry:document.getElementById('cExpiry').value,host:document.getElementById('cHost').value,username:document.getElementById('cUser').value,password:document.getElementById('cPass').value,m3u:document.getElementById('cM3U').value,epg:document.getElementById('cEPG').value};copyText(makeMessage(c)).then(ok=>alert(ok?"Message client copié !":"Copiez manuellement."))}
function clearConv(){document.getElementById('m3u').value="";document.getElementById('convMsg').innerHTML="";document.getElementById('convResult').style.display="none";converted={}}
renderDashboard();renderClients();fillMessageClients();

<script>
(function(){
  const original = window.renderDashboard;
  function checkExpirationNotifications(){
    try{
      const clients = JSON.parse(localStorage.getItem("cm_clients") || "[]");
      const today = new Date(); today.setHours(0,0,0,0);
      const sent = JSON.parse(localStorage.getItem("cm_notified") || "{}");
      clients.forEach((c, i) => {
        if(!c.expiry) return;
        const d = new Date(c.expiry+"T00:00:00");
        const days = Math.ceil((d-today)/86400000);
        if(![7,3,1,0].includes(days)) return;
        const key = i+"_"+c.expiry+"_"+days;
        if(sent[key]) return;
        const title = days===0 ? "🔴 Abonnement expire aujourd'hui" :
                      days<0 ? "🔴 Abonnement expiré" :
                      "🔔 Abonnement bientôt expiré";
        const body = `${c.name || "Client"} — expiration : ${c.expiry} (${days===0?"aujourd'hui":"dans "+days+" jour(s)"})`;
        if(window.clientManager && typeof window.clientManager.notify==='function') window.clientManager.notify(title, body); else console.log(title, body);
        sent[key]=Date.now();
      });
      localStorage.setItem("cm_notified", JSON.stringify(sent));
    }catch(e){}
  }
  setTimeout(checkExpirationNotifications, 1200);
  setInterval(checkExpirationNotifications, 60*60*1000);
})();
