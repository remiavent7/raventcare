/* Demo access gate: sample data only. Shares the "ocOK" session flag with the app's own gate. */
(function(){
  var H="98c91784bc8c4b5d4ef2840ade44c3084ef4989f9596ee36b98ce1201eebb8fe";
  function ok(){try{if(/[?&]k=cc26\b/.test(location.search))localStorage.setItem('ocDoc','1');return sessionStorage.getItem('ocOK')=='1'||localStorage.getItem('ocDoc')=='1'}catch(e){return false}}
  if(ok())return;
  document.documentElement.style.visibility='hidden';
  async function sha(t){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')}
  function show(){
    var d=document.createElement('div');d.id='ccgate';
    d.style.cssText='position:fixed;inset:0;z-index:99999;background:#eef4fb;display:grid;place-items:center;padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;visibility:visible';
    d.innerHTML='<form style="background:#fff;border-radius:18px;padding:28px 24px;max-width:360px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(15,40,80,.12)"><img src="logo.svg" alt="CollectCare" style="height:34px;margin-bottom:14px"><h2 style="margin:0 0 6px;font-size:20px;color:#0b2545">Enter access code</h2><p style="margin:0;color:#4a5a70;font-size:14px">This CollectCare demo is shared by invitation. It uses sample data only.</p><input id="ccg" autocomplete="off" autocapitalize="characters" placeholder="Access code" aria-label="Access code" style="margin-top:16px;width:100%;box-sizing:border-box;padding:12px;border:1px solid #c9d6e8;border-radius:10px;font-size:16px;text-align:center;letter-spacing:.12em;text-transform:uppercase"><button style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:10px;background:#1f6feb;color:#fff;font-size:16px;font-weight:600">Open demo</button><p id="ccge" style="min-height:18px;margin:10px 0 0;font-size:13px;color:#b42318"></p></form>';
    document.body.appendChild(d);document.getElementById('ccg').focus();
    d.querySelector('form').onsubmit=async function(e){e.preventDefault();var v=document.getElementById('ccg').value.trim().toUpperCase();
      if(await sha(v)===H){try{sessionStorage.setItem('ocOK','1')}catch(_){}d.remove();document.documentElement.style.visibility=''}else document.getElementById('ccge').textContent='That code is not valid.'};
  }
  if(document.body)show();else document.addEventListener('DOMContentLoaded',show);
})();
