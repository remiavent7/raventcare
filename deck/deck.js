(function(){
  var f=document.getElementById('f'),c=document.getElementById('code'),m=document.getElementById('msg'),b=document.getElementById('go');
  f.addEventListener('submit',async function(e){
    e.preventDefault();m.textContent='Opening the deck...';b.disabled=true;
    try{
      var buf=new Uint8Array(await (await fetch('deck.bin',{cache:'no-store'})).arrayBuffer());
      var salt=buf.slice(0,16),iv=buf.slice(16,28),ct=buf.slice(28);
      var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(c.value.trim().toLowerCase()),'PBKDF2',false,['deriveKey']);
      var key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:250000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
      var pdf=await crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct);
      var url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
      var a=document.getElementById('open');a.href=url;a.download='CollectCare-Seed-Deck.pdf';
      document.getElementById('ok').hidden=false;f.hidden=true;
      location.href=url;
    }catch(err){m.textContent='That code did not work. Please check it and try again.';b.disabled=false;}
  });
})();
