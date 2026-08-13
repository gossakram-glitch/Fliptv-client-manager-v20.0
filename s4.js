
window.fillMessageClientsSafe=function(){
  const s=document.getElementById("messageClient"); if(!s)return;
  const old=s.value;
  s.innerHTML='<option value="">Choisir un client…</option>'+clients.map((c,i)=>`<option value="${i}">${esc(c.name)} — ${frDate(c.expiry)}</option>`).join("");
  if(old!=="")s.value=old;
  updateMessageHeader();
};
window.previewMessageSafe=function(){
  const s=document.getElementById("messageClient"), e=document.getElementById("messagePreview");
  if(!s||!e)return;
  e.value=s.value===""?"":makeMessage(clients[Number(s.value)]);
  updateMessageHeader();
};
