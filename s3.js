
(function(){
  const f=document.getElementById("m3uFile");
  if(f) f.addEventListener("change",function(){
    const file=this.files && this.files[0];
    if(!file) return;
    const reader=new FileReader();
    reader.onload=function(){document.getElementById("m3u").value=String(reader.result||"");};
    reader.readAsText(file);
  });
})();
