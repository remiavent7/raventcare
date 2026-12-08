(function(){
  var f=document.getElementById('f'),c=document.getElementById('code'),m=document.getElementById('msg'),b=document.getElementById('go');
  async function open(file,code){
    var buf=new Uint8Array(await (await fetch(file,{cache:'no-store'})).arrayBuffer());
    var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
    var key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:buf.slice(0,16),iterations:250000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
    var pdf=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(16,28)},key,buf.slice(28));
    return URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
  }
  f.addEventListener('submit',async function(e){
    e.preventDefault();m.textContent='Unlocking...';b.disabled=true;
    var code=c.value.trim().toLowerCase();
    try{
      var d=await open('deck.bin',code),su=await open('summary.bin',code),mo=await open('model.bin',code);
      var a=document.getElementById('od');a.href=d;
      var a2=document.getElementById('om');a2.href=mo;document.getElementById('os').href=su;
      document.getElementById('ok').hidden=false;f.hidden=true;
    }catch(err){m.textContent='That code did not work. Please check it and try again.';b.disabled=false;}
  });
})();
