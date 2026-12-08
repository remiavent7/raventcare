(function(){
"use strict";
const $=s=>document.querySelector(s);
const M=Object.fromEntries(D.members.map(m=>[m.id,m]));
const money=n=>"$"+Math.round(n).toLocaleString("en-US");
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const dt=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const TODAY=dt(D.today);
const S={tab:"home",stack:[],checked:false,picked:false,refills:{},seg:"over",sent:false,booked:null,ack:false};
try{Object.assign(S,JSON.parse(localStorage.getItem("ccFamS")||"{}"),{tab:"home",stack:[]})}catch(e){}
const save=()=>{try{const {tab,stack,...k}=S;localStorage.setItem("ccFamS",JSON.stringify(k))}catch(e){}};

/* icons */
const P={
home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
fam:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
pill:'<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="m8.6 8.6 6.8 6.8"/>',
wallet:'<rect x="2.5" y="5" width="19" height="15" rx="3"/><path d="M2.5 9.5h19M16 14.5h2"/>',
bell:'<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
chev:'<path d="m9 5 7 7-7 7"/>',back:'<path d="m15 5-7 7 7 7"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',
check:'<path d="m4.5 12.5 5 5 10-11"/>',heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
drop:'<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>',send:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
bot:'<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 12.5h.01M15 12.5h.01M9.5 16h5"/>',
shield:'<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
alert:'<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
vid:'<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',
iv:'<path d="M8 3h8M9 3v6l-3 5a4 4 0 0 0 3.5 6h5a4 4 0 0 0 3.5-6l-3-5V3"/><path d="M7.5 14h9"/>',
steth:'<path d="M5 3v5a5 5 0 0 0 10 0V3"/><path d="M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>',
school:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
phone:'<path d="M5 3h3.5l2 5-2.5 1.5a11 11 0 0 0 6.5 6.5l1.5-2.5 5 2V19a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12.5 5.8"/><path d="M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.1-1.1"/>',
spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
doc:'<path d="M6 2.5h8l4.5 4.5V21a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5z"/><path d="M14 2.5V7h4.5M8.5 12h7M8.5 16h7"/>',
car:'<path d="M5 16.5V12l2-5h10l2 5v4.5M3.5 12h17"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>'
};
const I=(n,s=22,w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const av=(m,c="")=>`<span class="av ${c}" style="background:${m.color}">${m.ini}</span>`;
const chip=([t,k])=>`<span class="chip ${k||""}">${t}</span>`;
const fmtD=s=>{const d=dt(s);return `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`};
const daysTo=s=>Math.round((dt(s)-TODAY)/864e5);

/* toast */
let tt;function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2200);if(navigator.vibrate)navigator.vibrate(12)}

/* sheet */
const wrap=$("#sheetWrap"),sheet=$("#sheet");
function openSheet(html){sheet.innerHTML='<div class="grab"></div>'+html;sheet.scrollTop=0;wrap.classList.add("open");wrap.setAttribute("aria-hidden","false")}
function closeSheet(){wrap.classList.remove("open");wrap.setAttribute("aria-hidden","true")}
$("#sheetBg").onclick=closeSheet;
let sy=null;sheet.addEventListener("touchstart",e=>{if(sheet.scrollTop<=0)sy=e.touches[0].clientY},{passive:true});
sheet.addEventListener("touchmove",e=>{if(sy!==null){const dy=e.touches[0].clientY-sy;if(dy>0){sheet.style.transition="none";sheet.style.transform=`translateY(${dy}px)`}}},{passive:true});
sheet.addEventListener("touchend",e=>{if(sy===null)return;const dy=(e.changedTouches[0].clientY-sy);sheet.style.transition="";sheet.style.transform="";sy=null;if(dy>110)closeSheet()});
const shHead=t=>`<div class="sh-head"><h3>${t}</h3><button class="x" data-a="close" aria-label="Close">${I("x",16,2.5)}</button></div>`;

/* nav */
const TABS=[["home","Home","home"],["fam","Family","fam"],["care","Care","cal"],["meds","Meds","pill"],["wallet","Wallet","wallet"]];
function renderTabs(){
  const ready=D.rx.filter(r=>r.st[1]==="bad"&&!S.picked).length;
  $("#tabs").innerHTML=TABS.map(([id,l,ic])=>`<button class="tab ${S.tab===id?"on":""}" data-tab="${id}">${I(ic,25,S.tab===id?2.3:1.9)}${l}${id==="meds"&&ready?`<span class="badge">${ready}</span>`:""}</button>`).join("");
}
function go(tab){S.tab=tab;S.stack=[];render(true)}
function push(v){S.stack.push(v);render(true)}
function pop(){S.stack.pop();render(true)}

function header(title,sub,right=""){
  const back=S.stack.length?`<button class="back" data-a="pop">${I("back",22,2.5)}${S.stack.length>1?"Back":(TABS.find(t=>t[0]===S.tab)||[])[1]}</button>`:"";
  return `${back?`<div class="top-row">${back}${right}</div>`:""}<div class="top-row"><div><h1>${title}</h1>${sub?`<div class="sub">${sub}</div>`:""}</div>${back?"":right}</div>`;
}
const bell=()=>`<button class="iconbtn" data-a="notes" aria-label="Notifications">${I("bell",20)}${S.checked&&S.picked?"":'<span class="dot"></span>'}</button>`;

/* ---------- HOME ---------- */
function home(){
  const f=D.fam,left=daysTo("2026-12-31")+1;
  const week=D.cal.filter(e=>daysTo(e.d)>=0&&daysTo(e.d)<=4);
  let h=`<div class="hello"><div class="date">Saturday, December 5</div></div>`;
  h+=`<div class="hero"><div class="k">Family out-of-pocket max</div><div class="v">Met · ${money(f.oopFam)}</div>
   <div class="meter"><i style="width:100%"></i></div>
   <div class="note">Since ${f.metOn}, covered care is <b>$0 for all four of you</b> on the Anthem plan. ${left} days left to use it.</div>
   <div class="hb"><button data-a="useit">${I("spark",15)} What to book before Jan 1</button><button data-a="reset">2027 plan</button></div></div>`;
  h+=`<div class="sec"><h2>Needs you</h2></div>`;
  if(!S.picked)h+=`<button class="alert" data-a="rx-ready"><span class="ic red">${I("pill",20)}</span><span class="grow" style="flex:1"><div class="t">Christian’s methotrexate is ready</div><div class="d">CVS Pharmacy · Long Beach · $0 · pick up by Dec 12</div></span><span class="chev">${I("chev",18)}</span></button>`;
  if(!S.checked)h+=`<button class="alert pulse" data-a="checkin"><span class="ic blue">${I("bot",20)}</span><span style="flex:1"><div class="t">Christian’s check-in with Jerry</div><div class="d">2 minutes · goes to Dr. Patel before Tuesday’s infusion</div></span><span class="chev">${I("chev",18)}</span></button>`;
  else h+=`<button class="alert" data-a="checkin-res"><span class="ic green">${I("check",20,2.6)}</span><span style="flex:1"><div class="t">Christian checked in today</div><div class="d">Pain ${S.lastPain??1}/10 · ${S.sent?"sent to Dr. Patel":"tap to send to Dr. Patel"}</div></span><span class="chev">${I("chev",18)}</span></button>`;
  h+=`<button class="alert" data-a="conflict"><span class="ic amber">${I("car",20)}</span><span style="flex:1"><div class="t">Two visits Tuesday morning</div><div class="d">Christian 8:00 infusion and Colin 9:30 oncology. Plan the drive.</div></span><span class="chev">${I("chev",18)}</span></button>`;
  h+=`<button class="alert" data-a="specialists"><span class="ic teal">${I("steth",20)}</span><span style="flex:1"><div class="t">Specialist referral</div><div class="d">10 specialists near you for any specialty · schedule in a tap</div></span><span class="chev">${I("chev",18)}</span></button>`;
  h+=`<div class="sec"><h2>Family</h2><a data-tab="fam">See all</a></div><div class="fam-strip">${D.members.map(m=>`<button data-m="${m.id}" style="--ring:${m.id==="christian"?"#0b8fb0":"transparent"}">${av(m)}<span>${m.first}</span></button>`).join("")}</div>`;
  h+=`<div class="sec"><h2>This week</h2><a data-tab="care">Calendar</a></div><div class="card tight timeline">${week.map(evRow).join("")}</div>`;
  h+=`<div class="sec"><h2>Christian at a glance</h2><a data-m="christian">Open</a></div>`;
  h+=`<button class="card" data-m="christian" style="width:100%;text-align:left;display:block"><div class="between"><div class="row">${av(M.christian)}<div><div class="b">Crohn’s · in remission</div><div class="sm mut">CRP 0.4 normal · drug level on target</div></div></div><span class="chip ok">Good week</span></div>
   ${painChart(true)}<div class="xs mut" style="margin-top:4px">Belly pain from daily check-ins · last 14 days</div></button>`;
  h+=`<div class="sec"><h2>Connected</h2><a data-a="sources">Manage</a></div><div class="sources">${D.sources.map(s=>`<button class="src" data-a="sources"><div class="lg ${s.cls}">${s.lg}</div><div>${s.d}</div><div class="okd">${I("check",11,3)} Live</div></button>`).join("")}</div>`;
  h+=`<p class="foot">Sample family for demonstration. No real patient data.</p>`;
  return [header("Hi, Chris","Yates Family · 5 people",bell()),h];
}
function evRow(e){
  const d=dt(e.d),m=M[e.who],ic={inf:"iv",visit:"steth",video:"vid",rx:"pill",jerry:"bot"}[e.kind];
  return `<button class="ev" data-ev="${D.cal.indexOf(e)}"><div class="when"><div class="m">${MON[d.getMonth()]}</div><div class="dd">${d.getDate()}</div><div class="w">${WD[d.getDay()]}</div></div>
  <div style="flex:1;min-width:0"><div class="b" style="font-size:14.5px">${e.ti}</div><div class="sm mut">${e.t} · ${e.place}</div>
  <div class="row" style="gap:6px;margin-top:6px">${av(m,"sm")}<span class="xs b">${m.first}</span>${e.cost?`<span class="chip ${e.cost==="$0"?"ok":"warn"}">${e.cost}</span>`:""}${e.conflict?'<span class="chip warn">Overlaps</span>':""}</div></div></button>`;
}

/* ---------- FAMILY ---------- */
function family(){
  let h=`<div class="card tight list">${D.members.map(m=>`<button class="li" data-m="${m.id}">${av(m)}<div class="grow"><div class="t">${m.name} <span class="mut sm" style="font-weight:500">· ${m.age}</span></div><div class="d">${m.rel}</div><div class="row" style="gap:5px;margin-top:6px;flex-wrap:wrap">${m.tags.map(chip).join("")}</div></div><span class="chev">${I("chev",18)}</span></button>`).join("")}</div>`;
  h+=`<div class="sec"><h2>Who can see what</h2></div><div class="card"><div class="sm">
  <div class="between" style="margin-bottom:9px"><span><b>Chris</b> · owner</span><span class="chip ac">Everyone</span></div>
  <div class="between" style="margin-bottom:9px"><span><b>Colin</b> · spouse</span><span class="chip ac">Everyone but Chayanne</span></div>
  <div class="between" style="margin-bottom:9px"><span><b>Chayanne</b> · adult</span><span class="chip vio">Only herself</span></div>
  <div class="between"><span><b>Margaret</b> · Chris is POA</span><span class="chip">Medicare form on file</span></div></div></div>`;
  h+=`<button class="btn ghost full" data-a="invite">${I("plus",18)} Invite a caregiver or doctor</button>`;
  return [header("Family","Anthem PPO + Medicare · Long Beach"),h];
}

function member(id){
  const m=M[id];
  if(id==="christian")return christian();
  if(m.priv)return [header(m.first,m.rel),`<div class="mhead">${av(m,"lg")}<div><h2>${m.name}</h2><div class="sm mut">${m.age} · ${m.line}</div></div></div>
   <div class="lock">${I("lock",30)}<div class="bb" style="margin-top:8px">Chayanne’s health records are private</div><p class="sm mut" style="margin-top:4px">She’s 19, so she has her own login and decides what to share. You still see what she has shared with you.</p></div>
   <div class="sec"><h2>Shared with you</h2></div><div class="card tight list">
   <button class="li" data-a="card-chayanne"><span class="ic blue alert" style="padding:0;box-shadow:none;width:38px;margin:0">${I("wallet",19)}</span><div class="grow"><div class="t">Insurance card</div><div class="d">Anthem PPO · member -03</div></div><span class="chev">${I("chev",18)}</span></button>
   <div class="li"><span class="ic red alert" style="padding:0;box-shadow:none;width:38px;margin:0">${I("heart",19)}</span><div class="grow"><div class="t">Emergency contacts</div><div class="d">Chris and Colin</div></div><span class="chip ok">Shared</span></div>
   <div class="li"><span class="ic green alert" style="padding:0;box-shadow:none;width:38px;margin:0">${I("shield",19)}</span><div class="grow"><div class="t">Her annual physical isn’t booked</div><div class="d">$0 and family max met. We sent her a nudge.</div></div><span class="chip warn">To do</span></div></div>`];
  const x=D[id];
  let h=`<div class="mhead">${av(m,"lg")}<div><h2>${m.name}</h2><div class="sm mut">${m.age} · ${m.rel}</div><div class="row" style="gap:5px;margin-top:6px;flex-wrap:wrap">${m.tags.map(chip).join("")}</div></div></div>`;
  if(x){
    h+=`<div class="card sm">${x.intro}</div><div class="kpis">${x.kpis.map(kpi).join("")}</div>`;
    h+=`<div class="sec"><h2>Their story</h2></div><div class="card"><div class="story">${x.story.map((s,i)=>`<div class="st ${i===x.story.length-1?"now":""}"><div class="sd">${s[0]}</div><div class="stt">${s[1]}</div><div class="sm mut">${s[2]}</div></div>`).join("")}</div></div>`;
  }else{
    h+=`<div class="card sm">Healthy. Annual physical done Aug 18 ($0). Flu shot Oct 6 at CVS MinuteClinic. As account owner, Chris manages Christian’s care and is Margaret’s caregiver.</div>`;
  }
  const rx=D.rx.filter(r=>r.who===id);
  if(rx.length)h+=`<div class="sec"><h2>Medicines</h2><a data-tab="meds">CVS</a></div><div class="card tight list">${rx.map(rxRow).join("")}</div>`;
  const up=D.cal.filter(e=>e.who===id&&daysTo(e.d)>=0);
  if(up.length)h+=`<div class="sec"><h2>Coming up</h2></div><div class="card tight timeline">${up.map(evRow).join("")}</div>`;
  if(id==="margaret")h+=`<div class="sec"><h2>Caregiver tools</h2></div><div class="card sm"><div style="margin-bottom:8px"><b>Pill reminders</b> go to Chris’s phone if she misses her bedtime donepezil.</div><div style="margin-bottom:8px"><b>Power of attorney</b> and Medicare authorization (CMS-10106) are on file.</div><div><b>Backup caregiver:</b> Colin, weekday afternoons.</div></div>`;
  h+=`<p class="foot">Sample care history. Not a real patient.</p>`;
  return [header(m.first,m.rel),h];
}
const kpi=([k,v,d,c])=>`<div class="kpi"><div class="k">${k}</div><div class="v" style="${v.length>14?"font-size:16px":""}">${v}</div><div class="d ${c||""}">${d}</div></div>`;

/* ---------- CHRISTIAN ---------- */
function christian(){
  const m=M.christian,c=D.christian;
  let h=`<div class="mhead">${av(m,"lg")}<div><h2>${m.name}</h2><div class="sm mut">15 · ${c.dx}</div><div class="row" style="gap:5px;margin-top:6px;flex-wrap:wrap"><span class="chip ok">In remission</span><span class="chip ac">Since ${c.since}</span></div></div></div>`;
  const segs=[["over","Overview"],["labs","Labs"],["cost","Visits & cost"],["school","School"],["team","Care team"]];
  h+=`<div class="seg">${segs.map(([k,l])=>`<button class="${S.seg===k?"on":""}" data-seg="${k}">${l}</button>`).join("")}</div>`;
  if(S.seg==="over"){
    h+=`<div class="kpis">${c.kpis.map(kpi).join("")}</div>`;
    h+=`<div class="card"><div class="between"><div class="b">Daily check-ins</div><span class="chip ${S.checked?"ok":"ac"}">${S.checked?"Done today":"Due today"}</span></div>${painChart(false)}
     <div class="row sm mut" style="gap:14px;margin-top:4px"><span><b style="color:var(--ac)">■</b> Belly pain (0–10)</span><span><b style="color:#9fdcec">■</b> Bathroom trips</span></div>
     <div class="row" style="gap:8px;margin-top:12px">${S.checked?`<button class="btn sm sec2" data-a="checkin-res">See today’s</button>`:`<button class="btn sm" data-a="checkin">${I("bot",16)} Check in now</button>`}<button class="btn sm ${S.sent?"ok":"ghost"}" data-a="summary">${S.sent?I("check",15,3)+" Sent to Dr. Patel":I("send",15)+" Send to Dr. Patel"}</button></div></div>`;
    h+=`<div class="sec"><h2>His story</h2></div><div class="card sm" style="margin-bottom:10px">${c.intro}</div><div class="card"><div class="story">${c.story.map((s,i)=>`<div class="st ${i===c.story.length-1?"now":""}"><div class="sd">${s[0]}</div><div class="stt">${s[1]}</div><div class="sm mut">${s[2]}</div></div>`).join("")}</div></div>`;
    h+=`<div class="sec"><h2>Coming up</h2></div><div class="card tight timeline">${D.cal.filter(e=>e.who==="christian"&&daysTo(e.d)>=0).map(evRow).join("")}</div>`;
    h+=`<button class="btn full" data-a="book" style="margin-bottom:10px">${I("plus",18)} Book a visit for Christian</button>`;
    h+=`<div class="sec"><h2>Emergency card</h2><a data-a="ec">Full screen</a></div>${ecCard()}`;
  }
  if(S.seg==="labs"){
    h+=`<div class="card sm" style="display:flex;gap:10px;align-items:center"><span class="ic teal alert" style="padding:0;box-shadow:none;margin:0;width:38px">${I("link",18)}</span><span>Pulled from <b>MyChart at Miller Children’s</b> automatically. Last update Nov 18.</span></div>`;
    h+=`<div class="card tight">${c.labs.map(labRow).join("")}</div>`;
    h+=`<div class="card"><div class="jerry"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:34px;height:34px">${I("bot",17)}</span><div class="sm"><b>Jerry, in plain words:</b> The inflammation from his October flare has calmed down. CRP and calprotectin are back to normal. His iron is almost back, and his infliximab level is in the target range again. Good news to bring to Tuesday’s infusion.</div></div></div>`;
  }
  if(S.seg==="cost"){
    h+=`<div class="kpis">${kpi(["2026 billed",money(c.billed26),"7 visits and stays"])}${kpi(["Family paid",money(c.paid26),"all in January","up"])}</div>`;
    h+=`<div class="card sm"><b>Why it’s $0 now:</b> His Jan 13 infusion met his own $7,200 max. Once Colin met hers on Feb 12, the family hit $14,400, so the rest of 2026 is covered in full.</div>`;
    h+=`<div class="card tight list">${c.visits.map(v=>`<div class="li"><div class="grow"><div class="t">${v[1]}</div><div class="d">${v[0]} · ${v[2]} · billed ${v[3]}</div></div><span class="chip ${v[4]==="$0"?"ok":"warn"}">You paid ${v[4]}</span></div>`).join("")}</div>`;
    h+=`<button class="alert" data-a="reset"><span class="ic amber">${I("alert",20)}</span><span style="flex:1"><div class="t">Heads up for Feb 2</div><div class="d">The plan resets Jan 1. His first 2027 infusion could cost about $7,200. See how to cut that.</div></span><span class="chev">${I("chev",18)}</span></button>`;
  }
  if(S.seg==="school"){
    h+=`<div class="card"><div class="row" style="margin-bottom:10px"><span class="ic vio alert" style="padding:0;box-shadow:none;margin:0;width:38px">${I("school",19)}</span><div><div class="b">Wilson High School · 10th grade</div><div class="sm mut">504 plan on file · shared with the nurse</div></div></div><ul class="sm" style="padding-left:18px;display:grid;gap:6px">${c.school.map(s=>`<li>${s}</li>`).join("")}</ul></div>`;
    h+=`<button class="btn full" data-a="schoolnote">${I("doc",18)} Send Tuesday’s absence note</button>`;
  }
  if(S.seg==="team"){
    h+=`<div class="card tight list">${c.team.map(t=>`<div class="li"><div class="grow"><div class="xs b" style="color:var(--ac);text-transform:uppercase;letter-spacing:.04em">${t[0]}</div><div class="t">${t[1]}</div><div class="d">${t[2]}</div></div><a class="iconbtn" href="tel:${t[3].replace(/\D/g,"")}" aria-label="Call">${I("phone",17)}</a></div>`).join("")}</div>`;
    h+=`<p class="foot">Doctor names and phone numbers are samples.</p>`;
  }
  return [header("Christian","Son · you manage his care"),h];
}
function ecCard(){const e=D.christian.ec;return `<button class="ec" data-a="ec" style="display:block;width:100%;text-align:left"><div class="between" style="margin-bottom:10px"><div class="bb" style="font-size:17px">${I("heart",18,2.5)} Christian Yates · 15</div><span class="xs b" style="opacity:.85">Works offline</span></div>
<div class="k">Condition</div><div class="v">${e.cond}</div><div class="k">Avoid</div><div class="v">${e.avoid}</div><div class="k">GI doctor</div><div class="v" style="margin:0">${e.gi}</div></button>`}

/* charts */
function painChart(mini){
  const d=D.christian.checkins.slice();if(S.checked)d.push([S.lastPain??1,S.lastTrips??2]);
  const n=d.length,W=320,H=mini?70:110,pad=6,bw=(W-pad*2)/n;
  let bars="",line="";
  d.forEach(([p,t],i)=>{const x=pad+i*bw;const th=(t/8)*(H-14);bars+=`<rect x="${x+bw*.18}" y="${H-th}" width="${bw*.64}" height="${th}" rx="3" fill="#cdeef6"/>`;});
  const pts=d.map(([p],i)=>[pad+i*bw+bw/2,H-6-(p/10)*(H-14)]);
  line=`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="#1f6fd1" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`+pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i===n-1?4.5:2.6}" fill="${i===n-1?"#1f6fd1":"#fff"}" stroke="#1f6fd1" stroke-width="2"/>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" style="margin-top:10px">${bars}${line}</svg>`;
}
function labRow(l){
  const W=300,H=64,vals=l.pts.map(p=>p[1]),mx=Math.max(...vals)*1.15,mn=Math.min(0,...vals);
  const pts=l.pts.map((p,i)=>[14+i*(W-28)/(l.pts.length-1),H-14-((p[1]-mn)/(mx-mn))*(H-26)]);
  const last=l.pts[l.pts.length-1],prev=l.pts[l.pts.length-2];
  return `<div class="lab"><div class="between"><div><div class="b">${l.n}</div><div class="xs mut">Normal ${l.ref} ${l.u}</div></div><div style="text-align:right"><div class="bb" style="font-size:20px">${last[1]} <span class="xs mut">${l.u}</span></div>${chip(l.st)}</div></div>
  <svg class="chart" viewBox="0 0 ${W} ${H}" style="margin-top:6px"><polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="#1f6fd1" stroke-width="2.2"/>${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="${i===pts.length-1?"#1f6fd1":"#fff"}" stroke="#1f6fd1" stroke-width="2"/><text x="${p[0]}" y="${H-1}" font-size="9.5" text-anchor="middle" fill="#7b8ca6" font-family="Satoshi,sans-serif">${l.pts[i][0]}</text>`).join("")}</svg></div>`;
}

/* ---------- CARE ---------- */
function care(){
  const f=S.calF||"all";
  const evs=D.cal.filter(e=>daysTo(e.d)>=0&&(f==="all"||e.who===f));
  let h=`<div class="seg"><button class="${f==="all"?"on":""}" data-cf="all">Everyone</button>${D.members.filter(m=>!m.priv).map(m=>`<button class="${f===m.id?"on":""}" data-cf="${m.id}">${m.first}</button>`).join("")}</div>`;
  let cur="";
  evs.forEach(e=>{const mo=dt(e.d).getMonth();const lab=mo===11?"December":MON[mo]==="Jan"?"January 2027":"February 2027";if(lab!==cur){if(cur)h+="</div>";cur=lab;h+=`<div class="sec"><h2>${lab}</h2></div><div class="card tight timeline">`}h+=evRow(e)});
  if(cur)h+="</div>";
  if(S.booked)h=h.replace('<div class="sec"><h2>December</h2></div><div class="card tight timeline">',`<div class="sec"><h2>December</h2></div><div class="card tight timeline">${evRow(S.booked)}`);
  h+=`<button class="btn full" data-a="book" style="margin-top:6px">${I("plus",18)} Book a visit</button>`;
  h+=`<div class="sec"><h2>Specialist referral</h2><a data-a="specialists">All</a></div><div class="card sm" style="margin-bottom:10px">Pick a specialty to see the 10 closest specialists near Long Beach and schedule. No referral needed on your plans.</div>${spGrid()}`;
  h+=`<div class="sec"><h2>Before every visit</h2></div><div class="card sm">CollectCare fills out check-in forms from what it already knows, checks the visit is covered, and can send a 1-page summary to the doctor. No clipboard.</div>`;
  return [header("Care","Everyone’s visits in one calendar"),h];
}

/* ---------- MEDS ---------- */
function rxRow(r){
  const i=D.rx.indexOf(r),m=M[r.who];
  let st=r.st;if(r.st[1]==="bad"&&S.picked)st=["Picked up today","ok"];if(S.refills[i])st=["Refill sent to CVS","ok"];
  return `<button class="li" data-rx="${i}">${av(m,"sm")}<div class="grow"><div class="t">${r.n}</div><div class="d">${r.how}</div><div class="row" style="gap:5px;margin-top:5px;flex-wrap:wrap">${chip(st)}<span class="chip">${r.cost}</span></div></div><span class="chev">${I("chev",18)}</span></button>`;
}
function meds(){
  let h=`<div class="card" style="display:flex;gap:12px;align-items:center"><div class="bb cvs" style="font-size:22px;letter-spacing:-.03em">CVS</div><div style="flex:1"><div class="b">CVS Pharmacy · Long Beach</div><div class="sm mut">Linked for all 5 · open until 10 PM</div></div><span class="chip ok">${I("check",11,3)} Live</span></div>`;
  if(!S.picked)h+=`<button class="alert" data-a="rx-ready"><span class="ic red">${I("pill",20)}</span><span style="flex:1"><div class="t">1 ready for pickup</div><div class="d">Christian · methotrexate 15 mg · $0</div></span><span class="btn sm">Details</span></button>`;
  h+=`<div class="card sm" style="display:flex;gap:10px"><span style="color:var(--warn)">${I("shield",20)}</span><span><b>Safety check:</b> no conflicts across the family’s 13 medicines. Christian’s chart flags <b>no ibuprofen or naproxen</b>, which can set off Crohn’s flares.</span></div>`;
  ["christian","colin","margaret","chris"].forEach(id=>{const rs=D.rx.filter(r=>r.who===id);h+=`<div class="sec"><h2>${M[id].first}</h2><span class="sm mut">${rs.filter(r=>!r.past).length} active</span></div><div class="card tight list">${rs.map(rxRow).join("")}</div>`});
  h+=`<div class="card sm"><b>Margaret’s Part D:</b> she reached the $2,100 yearly drug cap in August, so her medicines are $0 for the rest of 2026.</div>`;
  return [header("Meds","CVS and the infusion center, together"),h];
}

/* ---------- WALLET ---------- */
function wallet(){
  const f=D.fam;
  let h=`<div class="icard anth" data-a="flip"><div class="between"><div class="brand">Anthem Blue Cross</div><div class="xs b">PPO · HSA</div></div><div class="num">XEB 71845203</div>
  <div class="meta"><div>Members<b>4 · -01 to -04</b></div><div>Group<b>LB-20417</b></div><div>Rx BIN<b>020099</b></div></div><div class="xs" style="margin-top:14px;opacity:.85">Tap to show at check-in · sample card</div></div>`;
  h+=`<div class="card"><div class="between"><div class="b">Family out-of-pocket</div><span class="chip ok">Max met ${f.metOn}</span></div><div class="bar"><i class="ok" style="width:100%"></i></div><div class="between xs mut"><span>${money(f.oopPaid)} of ${money(f.oopFam)}</span><span>Resets Jan 1</span></div>
  <div class="sm" style="margin-top:12px;display:grid;gap:7px">${["christian","colin","chris","chayanne"].map(id=>{const v={christian:7200,colin:7200,chris:0,chayanne:0}[id];return `<div class="between"><span class="row" style="gap:8px">${av(M[id],"sm")}${M[id].first}</span><span class="b">${money(v)}</span></div>`}).join("")}</div></div>`;
  h+=`<div class="kpis">${kpi(["Family HSA",money(f.hsa),"for 2027 costs","up"])}${kpi(["Limited FSA",money(f.fsa),"use by Dec 31",""])}</div>`;
  h+=`<div class="icard mc" data-a="flip" style="min-height:150px"><div class="between"><div class="brand medicare">Medicare</div><div class="xs b">Margaret Yates</div></div><div class="num" style="margin:16px 0 8px">4TQ7-RM2-KX58</div><div class="meta"><div>Part A<b>Hospital</b></div><div>Part B<b>Medical</b></div><div>+ Plan G<b>Part D</b></div></div></div>`;
  h+=`<div class="sec"><h2>Recent bills</h2><span class="sm mut">Plain-English EOBs</span></div><div class="card tight list">${D.claims.map((c,i)=>`<button class="li" data-cl="${i}">${av(M[c.who],"sm")}<div class="grow"><div class="t">${c.ti}</div><div class="d">${c.d} · billed ${money(c.b)}</div></div><span class="chip ${c.y?"warn":"ok"}">You owe ${money(c.y)}</span></button>`).join("")}</div>`;
  h+=`<div class="card sm"><b>2026 so far:</b> ${money(f.billed26)} billed on the Anthem plan. Your family paid ${money(f.paid26)}.</div>`;
  return [header("Wallet","Cards, balances and bills"),h];
}

/* ---------- SHEETS ---------- */
const A={
close:closeSheet,pop,
notes(){openSheet(shHead("Notifications")+`<div class="card tight list">
 ${S.picked?"":`<button class="li" data-a="rx-ready"><span class="ic red alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("pill",18)}</span><div class="grow"><div class="t">Prescription ready</div><div class="d">CVS · Christian’s methotrexate · 8:12 AM</div></div></button>`}
 <div class="li"><span class="ic teal alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("link",18)}</span><div class="grow"><div class="t">New lab results</div><div class="d">MyChart · Christian · CRP normal</div></div></div>
 <div class="li"><span class="ic green alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("shield",18)}</span><div class="grow"><div class="t">Prior authorization approved</div><div class="d">Anthem · infliximab through Jun 2027</div></div></div>
 <div class="li"><span class="ic vio alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("heart",18)}</span><div class="grow"><div class="t">Grandma took her bedtime meds</div><div class="d">Margaret · 9:04 PM last night</div></div></div>
 <div class="li"><span class="ic amber alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("doc",18)}</span><div class="grow"><div class="t">Bill explained: $0 owed</div><div class="d">Anthem · Christian’s Nov 18 visit</div></div></div></div>`)},
useit(){openSheet(shHead("Use your $0 before Jan 1")+`<p class="sm mut" style="margin-bottom:12px">Your family met its $14,400 max on Feb 12, so covered care is $0 through Dec 31. CollectCare found these:</p>
<div class="card tight list">
<div class="li"><span class="ic green alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("steth",18)}</span><div class="grow"><div class="t">Christian’s Dec 15 GI visit</div><div class="d">Already booked · $0</div></div><span class="chip ok">Booked</span></div>
<div class="li"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("iv",18)}</span><div class="grow"><div class="t">Ask about moving his Feb 2 infusion to Dec 29</div><div class="d">Saves about $7,200 if Dr. Patel agrees it’s safe</div></div><span class="chip warn">Ask</span></div>
<div class="li"><span class="ic vio alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("shield",18)}</span><div class="grow"><div class="t">Chayanne’s annual physical</div><div class="d">Not done this year · nudge sent to her</div></div><span class="chip warn">To do</span></div>
<div class="li"><span class="ic teal alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("spark",18)}</span><div class="grow"><div class="t">Spend $1,240 left in the FSA</div><div class="d">Glasses or dental by Dec 31</div></div><span class="chip warn">Use it</span></div></div>
<button class="btn full" data-a="askpatel">${I("send",17)} Ask Dr. Patel about Dec 29</button>`)},
askpatel(){openSheet(shHead("Message sent")+`<div class="done"><div class="big">${I("check",36,3)}</div><div class="bb" style="font-size:19px">Sent to Dr. Patel’s office</div><p class="sm mut" style="margin-top:6px">We asked if Christian’s next infusion can move from Feb 2 to Dec 29, while the family max still applies. You’ll get her reply in MyChart and here.</p></div><button class="btn full" data-a="close">Done</button>`)},
reset(){openSheet(shHead("Getting ready for 2027")+`<div class="card"><div class="b">Jan 1: the plan year resets</div><p class="sm mut" style="margin-top:4px">Each person’s $7,200 deductible starts over. Christian’s Feb 2 infusion is billed at about $9,860, so you could owe about <b>$7,200</b> that day.</p></div>
<div class="card tight list">
<div class="li"><span class="ic green alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("spark",18)}</span><div class="grow"><div class="t">Drug maker’s copay program</div><div class="d">Commercial plans often qualify. It may cover most of his share. Enroll before Feb 2.</div></div></div>
<div class="li"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("wallet",18)}</span><div class="grow"><div class="t">HSA has ${money(D.fam.hsa)}</div><div class="d">Pay the infusion bill tax-free. 2027 limit is higher.</div></div></div>
<div class="li"><span class="ic amber alert" style="padding:0;box-shadow:none;margin:0;width:36px">${I("doc",18)}</span><div class="grow"><div class="t">Compare 2027 plans by Dec 31</div><div class="d">CollectCare checks each plan against this family’s real 2026 care</div></div></div></div>
<button class="btn full" data-a="close">Got it</button>`)},
conflict(){openSheet(shHead("Tuesday, Dec 8")+`<div class="card tight timeline">${D.cal.filter(e=>e.d==="2026-12-08").map(evRow).join("")}</div>
<div class="card sm"><b>Suggested plan:</b> Chris drives Christian to the infusion at 8:00 (it takes about 3 hours). Colin’s oncology visit is in the same Atlantic Ave area at 9:30, so she can drive herself and meet you for lunch. Margaret’s backup: her neighbor, Tuesday morning.</div>
<button class="btn full" data-a="plansent">${I("send",17)} Share plan with Colin</button>`)},
plansent(){closeSheet();toast("Plan shared with Colin")},
"rx-ready"(){openSheet(shHead("Ready for pickup")+`<div class="card"><div class="row">${av(M.christian)}<div><div class="b">Methotrexate 15 mg · 4 tablets</div><div class="sm mut">For Christian · once a week, Friday night</div></div></div>
<div class="sm" style="margin-top:12px;display:grid;gap:6px"><div class="between"><span class="mut">Pharmacy</span><b>CVS · Long Beach</b></div><div class="between"><span class="mut">Ready since</span><b>Today, 8:12 AM</b></div><div class="between"><span class="mut">You pay</span><b style="color:var(--ok)">$0 · family max met</b></div><div class="between"><span class="mut">Pick up by</span><b>Sat, Dec 12</b></div></div></div>
<div class="card sm">Reminder: take with folic acid on the other 6 days. Don’t give ibuprofen this week.</div>
<button class="btn full" data-a="picked">${I("check",18,2.6)} Mark as picked up</button><div style="height:8px"></div><button class="btn sec2 full" data-a="deliver">Have CVS deliver it today</button>`)},
picked(){S.picked=true;save();closeSheet();render();toast("Picked up · next refill Jan 2")},
deliver(){S.picked=true;save();closeSheet();render();toast("CVS delivery booked · 4–6 PM today")},
checkin(){S.ci={p:null,t:null,bl:null,en:null};ciRender()},
"checkin-res"(){openSheet(shHead("Today’s check-in")+jerryResult())},
summary(){openSheet(shHead("Send before the visit")+summaryDoc()+`<button class="btn full" data-a="dosend">${I("send",17)} Send to Dr. Patel via MyChart</button><p class="xs mut" style="text-align:center;margin-top:8px">You choose what’s shared. Nothing is sent without your OK.</p>`)},
dosend(){S.sent=true;save();openSheet(shHead("Sent")+`<div class="done"><div class="big">${I("check",36,3)}</div><div class="bb" style="font-size:19px">Dr. Patel has it</div><p class="sm mut" style="margin-top:6px">Delivered to Miller Children’s through MyChart at ${new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}. The infusion nurses will see it Tuesday morning.</p></div><button class="btn full" data-a="close">Done</button>`);render()},
book(){S.bk={who:"christian",slot:null};bkRender()},
ec(){const e=D.christian.ec;openSheet(`<div class="ec" style="margin-top:4px"><div class="bb" style="font-size:20px;margin-bottom:12px">${I("heart",20,2.5)} Emergency · Christian Yates</div><div class="k">Born</div><div class="v">Jan 19, 2011 · 15 yrs · 118 lb</div><div class="k">Condition</div><div class="v">${e.cond}</div><div class="k">Avoid</div><div class="v">${e.avoid}</div><div class="k">Allergies</div><div class="v">${e.allergy}</div><div class="k">Medicines</div><div class="v">${e.meds}</div><div class="k">GI doctor</div><div class="v">${e.gi}</div><div class="k">Preferred ER</div><div class="v">${e.er}</div><div class="k">Parents</div><div class="v" style="margin:0">${e.ice}</div></div>
<p class="xs mut" style="text-align:center;margin:10px 0">Shared with the school nurse. Works from the lock screen, even offline.</p><button class="btn full" data-a="close">Close</button>`)},
schoolnote(){closeSheet();toast("Absence note sent to Wilson High")},
invite(){toast("Invite link copied")},
sources(){openSheet(shHead("Connected accounts")+`<div class="card tight list">${D.sources.map(s=>`<div class="li"><div class="bb ${s.cls}" style="width:70px;font-size:14px">${s.lg}</div><div class="grow"><div class="t">${s.n}</div><div class="d">${s.d}</div></div><span class="chip ok">${I("check",11,3)} Live</span></div>`).join("")}</div>
<div class="card sm">Records come in under the federal patient right of access. Insurance benefits are checked live with the plan. You can disconnect any account at any time.</div><button class="btn sec2 full" data-a="close">Done</button>`)},
flip(){toast("Card shown full screen for check-in")},
"card-chayanne"(){toast("Chayanne’s card · member XEB71845203-03")}
};

/* check-in flow */
function ciRender(){
  const c=S.ci,pick=(k,v)=>c[k]===v?"on":"";
  const ok=c.p!==null&&c.t!==null&&c.bl!==null&&c.en!==null;
  openSheet(shHead("Hi Christian 👋".replace(" 👋",""))+`<div class="jerry" style="margin-bottom:16px"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:34px;height:34px">${I("bot",17)}</span><div class="bubble">Quick check-in before Tuesday’s infusion. 4 taps and you’re done.</div></div>
  <div class="q"><div class="ql">Belly pain today (0 = none)</div><div class="scale">${[...Array(11)].map((_,i)=>`<button class="opt ${pick("p",i)}" data-ci="p:${i}">${i}</button>`).join("")}</div></div>
  <div class="q"><div class="ql">Bathroom trips today</div><div class="opts">${[1,2,3,4,"5+"].map(v=>`<button class="opt ${pick("t",String(v))}" data-ci="t:${v}">${v}</button>`).join("")}</div></div>
  <div class="q"><div class="ql">Any blood?</div><div class="opts"><button class="opt ${pick("bl","No")}" data-ci="bl:No">No</button><button class="opt ${pick("bl","Yes")}" data-ci="bl:Yes">Yes</button></div></div>
  <div class="q"><div class="ql">Energy</div><div class="opts">${["Great","OK","Tired","Wiped out"].map(v=>`<button class="opt ${pick("en",v)}" data-ci="en:${v}">${v}</button>`).join("")}</div></div>
  <button class="btn full" data-a="cidone" ${ok?"":"disabled"}>Done</button>`);
}
A.cidone=function(){
  const c=S.ci;S.checked=true;S.lastPain=c.p;S.lastTrips=parseInt(c.t)||5;S.lastBl=c.bl;S.lastEn=c.en;save();
  openSheet(shHead("Check-in saved")+`<div class="jerry"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:34px;height:34px">${I("bot",17)}</span><div class="bubble typing"><span></span><span></span><span></span></div></div>`);
  setTimeout(()=>{openSheet(shHead("Check-in saved")+jerryResult());render()},1100);
};
function jerryResult(){
  const p=S.lastPain??1,bad=p>=5||S.lastBl==="Yes";
  const msg=bad?`Pain at ${p}/10${S.lastBl==="Yes"?" with blood":""} is higher than his usual 1–2. I’d send this to Dr. Patel now so the team can check it before Tuesday. If he has a fever over 101°F or can’t keep fluids down, call her office today.`
   :`Pain at ${p}/10 and ${S.lastTrips??2} trips is right in his normal range for the past 2 weeks. He looks ready for Tuesday’s infusion. I put a 1-page summary together for Dr. Patel.`;
  return `<div class="jerry" style="margin-bottom:12px"><span class="ic blue alert" style="padding:0;box-shadow:none;margin:0;width:34px;height:34px">${I("bot",17)}</span><div class="bubble">${msg}</div></div><div class="card">${painChart(false)}<div class="xs mut">Last 15 days · today highlighted</div></div>
  <button class="btn full ${S.sent?"ok":""}" data-a="${S.sent?"close":"summary"}">${S.sent?I("check",17,3)+" Already sent to Dr. Patel":I("send",17)+" Review and send to Dr. Patel"}</button>`;
}
function summaryDoc(){
  const p=S.checked?(S.lastPain??1):1;
  return `<div class="doc" style="margin-bottom:12px"><div class="between"><div class="bb">Pre-infusion summary</div><span class="xs mut">Dec 5, 2026</span></div><div class="xs mut">Christian Yates · DOB 01/19/2011 · Anthem XEB71845203-04</div>
<h4>Since last visit (Nov 18)</h4><ul><li>Daily check-ins 15 of 15 days. Belly pain average 1.6/10, today ${p}/10.</li><li>Bathroom trips 1–3 a day, no blood reported.</li><li>Weight 118 lb (+4 lb since Oct). Finished prednisone Nov 21.</li><li>Missed 0 school days since Nov 18.</li></ul>
<h4>Medicines (from CVS)</h4><ul><li>Methotrexate 15 mg weekly · picked up ${S.picked?"Dec 5":"(ready Dec 5)"}</li><li>Folic acid 1 mg, ferrous sulfate 325 mg, vitamin D3</li></ul>
<h4>Questions from the family</h4><ul><li>Can the Feb 2 infusion move to Dec 29 while our plan’s max is met?</li><li>Is his iron high enough to stop the supplement?</li></ul></div>`;
}
/* booking */
function bkRender(){
  const b=S.bk;b.mode=b.mode||"in";const v=b.mode==="video";
  const base=v?[["Mon, Dec 14","3:30 PM","Dr. Maya Patel","Pediatric GI"],["Tue, Dec 15","7:30 AM","Dr. Maya Patel","Pediatric GI"],["Thu, Dec 17","12:15 PM","Lena Okafor, RD","Nutrition"],["Fri, Dec 18","6:00 PM","Dr. Daniel Ruiz","Pediatrician"]]
    :[["Tue, Dec 15","4:00 PM","Dr. Maya Patel","Pediatric GI"],["Wed, Dec 16","9:00 AM","Dr. Maya Patel","Pediatric GI"],["Thu, Dec 17","8:15 AM","Lena Okafor, RD","Nutrition"],["Fri, Dec 18","2:00 PM","Dr. Daniel Ruiz","Pediatrician"]];
  const slots=base.map(x=>[x[0],x[1],x[2]+" · "+(v?"video":"in person"),x[3]]);
  openSheet(shHead("Book a visit")+`<div class="q"><div class="ql">For</div><div class="opts">${["christian","colin","margaret","chris"].map(id=>`<button class="opt ${b.who===id?"on":""}" data-bw="${id}">${M[id].first}</button>`).join("")}</div></div>
  <div class="q"><div class="ql">Type of visit</div><div class="opts"><button class="opt ${!v?"on":""}" data-bm="in">In person</button><button class="opt ${v?"on":""}" data-bm="video">Video visit</button></div>
  <div class="xs mut" style="margin-top:6px">${v?"Join from this app on your phone. No drive, no waiting room. Same $0 as in person.":"At the office. Check-in forms are filled out for you before you arrive."}</div></div>
  <div class="q"><div class="ql">Open times · in network${v?" · video":""}</div><div class="slots">${slots.map((s,i)=>`<button class="slot ${b.slot===i?"on":""}" data-bs="${i}"><div class="t">${s[0]}</div><div class="sm">${s[1]}</div><div class="xs mut">${s[2]}</div></button>`).join("")}</div></div>
  <div class="card sm" style="display:flex;gap:10px;align-items:center"><span style="color:var(--ok)">${I("shield",20)}</span><span><b>Checked with ${b.who==="margaret"?"Medicare":"Anthem"} just now:</b> ${v?"video visits covered, ":"in network, "}${b.who==="margaret"?"Medicare + Plan G, $0":"family max met, you pay $0"}.</span></div>
  <button class="btn full" data-a="bkdone" ${b.slot===null?"disabled":""}>Send request · $0</button>`);
  S._slots=slots;
}
A.bkdone=function(){const b=S.bk,s=S._slots[b.slot],v=b.mode==="video";const ds={"Mon, Dec 14":"2026-12-14","Tue, Dec 15":"2026-12-15","Wed, Dec 16":"2026-12-16","Thu, Dec 17":"2026-12-17","Fri, Dec 18":"2026-12-18"}[s[0]];
  S.booked={d:ds,t:s[1],who:b.who,ti:(v?"Video visit · ":"")+(s[3]==="Nutrition"?"Nutrition":s[3]),place:s[2],kind:v?"video":"visit",cost:"$0"};save();render();
  const f=M[b.who].first,cg=b.who==="margaret"?" Chris is added as her caregiver so he can join the call too.":"";
  openSheet(shHead("Request confirmed")+`<div class="done"><div class="big">${I("check",36,3)}</div><div class="bb" style="font-size:19px">${s[0]} · ${s[1]}</div><p class="sm mut" style="margin-top:6px">${f} with ${s[2]}. ${v?"The video link is on the family calendar and in this app. Tap Join up to 10 minutes early. CollectCare sends "+f+"’s latest notes to the doctor before the call."+cg:"Check-in forms are already filled out from "+f+"’s records, and it’s on the family calendar."}</p></div><button class="btn full" data-a="close">Done</button>`);};

/* specialist referral */
const SP_WHO={gi:"christian",neuro:"margaret",endo:"margaret",obgyn:"colin",cardio:"margaret"};
const SP_DAYS=["2026-12-07","2026-12-08","2026-12-09","2026-12-10","2026-12-11","2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18","2026-12-21","2026-12-22"];
const SP_TIMES=["8:00 AM","8:40 AM","9:20 AM","10:00 AM","10:45 AM","11:30 AM","1:00 PM","1:45 PM","2:30 PM","3:15 PM","4:00 PM","4:40 PM"];
function spSlots(k,i){const seed=(k.charCodeAt(0)*7+k.length*13+i*29)%97,out=[];for(let j=0;j<4;j++){const di=(seed%3)+j*2+(i>5?1:0);out.push([SP_DAYS[Math.min(di,SP_DAYS.length-1)],SP_TIMES[(seed+j*5)%SP_TIMES.length]])}return out}
function spNet(i){return i===3||i===8?["Check with Anthem","warn"]:["In network","ok"]}
function spGrid(){return `<div class="spg">${Object.entries(D.spec).map(([k,s])=>`<button class="spb" data-sp="${k}"><b>${s.n}</b><span>${s.s} · 10 nearby</span></button>`).join("")}</div>`}
A.specialists=function(){openSheet(shHead("Specialist referral")+`<p class="sm mut" style="margin-bottom:12px">Pick a specialty. We’ll show the 10 closest specialists to Long Beach and their open times. Your Anthem PPO doesn’t need a referral, and Margaret’s Medicare + Plan G doesn’t either.</p>${spGrid()}`)};
function spList(k){
  const s=D.spec[k];S.spk=k;
  openSheet(shHead(s.n+" near you")+`<div class="sm mut" style="margin-bottom:10px">10 closest to Long Beach · closest first</div>
  <div class="card tight list">${s.ps.map((p,i)=>{const sl=spSlots(k,i)[0],n=spNet(i);return `<div class="li" style="align-items:flex-start;flex-wrap:wrap"><span class="pnum2">${i+1}</span><div class="grow"><div class="t">${p.name}</div><div class="d">${p.sub?p.sub+" · ":""}${p.dist} mi · ${p.addr}</div><div class="d" style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">${chip(n)}<span class="chip ac">Next: ${fmtD(sl[0]).replace(/^\w+, /,"")} · ${sl[1]}</span></div>
  <div style="display:flex;gap:8px;margin-top:10px"><a class="btn sec2 sm2" href="tel:${p.phone.replace(/\D/g,"")}">${I("phone",15)} Call</a><button class="btn sm2" data-sx="${i}">${I("cal",15)} Schedule</button></div></div></div>`}).join("")}</div>
  <button class="btn sec2 full" data-a="specialists" style="margin-top:4px">${I("back",16)} Other specialties</button>
  <p class="foot">Real offices and phone numbers from the national NPI provider registry and local listings. Network status and open times are demo samples.</p>`);
}
function spBook(){
  const b=S.sx,s=D.spec[b.k],p=s.ps[b.i],sl=spSlots(b.k,b.i),n=spNet(b.i),med=b.who==="margaret";
  openSheet(shHead("Schedule")+`<div class="card"><div class="b">${p.name}</div><div class="sm mut">${s.n} · ${p.dist} mi · ${p.addr}</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${chip(n)}${p.npi?`<span class="chip">NPI ${p.npi}</span>`:""}</div></div>
  <div class="q"><div class="ql">Who is this for</div><div class="opts">${["chris","colin","christian","margaret"].map(id=>`<button class="opt ${b.who===id?"on":""}" data-sw="${id}">${M[id].first}</button>`).join("")}</div></div>
  <div class="q"><div class="ql">Visit type</div><div class="opts">${["New patient","Follow-up","Video visit"].map(v=>`<button class="opt ${b.vt===v?"on":""}" data-svt="${v}">${v}</button>`).join("")}</div></div>
  <div class="q"><div class="ql">Open times</div><div class="slots">${sl.map((x,i)=>`<button class="slot ${b.slot===i?"on":""}" data-ss="${i}"><div class="t">${fmtD(x[0])}</div><div class="sm">${x[1]}</div></button>`).join("")}</div></div>
  <div class="card sm" style="display:flex;gap:10px;align-items:center"><span style="color:var(--ok)">${I("shield",20)}</span><span><b>Referral:</b> ${med?"not needed with Medicare + Plan G. You pay $0.":"not needed on the Anthem PPO. Family max met, so you pay $0."}${n[1]==="warn"?" We’ll confirm this office is in network before the visit.":""}</span></div>
  <button class="btn full" data-a="spdone" ${b.slot===null?"disabled":""}>Confirm · $0</button>`);
}
A.spdone=function(){
  const b=S.sx,s=D.spec[b.k],p=s.ps[b.i],x=spSlots(b.k,b.i)[b.slot],m=M[b.who];
  const ev={d:x[0],t:x[1],who:b.who,ti:s.n+" · "+b.vt.toLowerCase(),place:p.name,kind:b.vt==="Video visit"?"video":"visit",cost:"$0",note:"Booked in CollectCare. "+p.addr+" · "+p.phone,sp:1};
  S.appts=(S.appts||[]).concat([ev]);save();D.cal.push(ev);D.cal.sort((a,c)=>a.d<c.d?-1:a.d>c.d?1:0);render();
  openSheet(shHead("Scheduled")+`<div class="done"><div class="big">${I("check",36,3)}</div><div class="bb" style="font-size:19px">${fmtD(x[0])} · ${x[1]}</div><p class="sm mut" style="margin-top:6px">${m.first} with ${p.name}, ${s.n.toLowerCase()}. It’s on the family calendar, check-in forms are filled out from ${m.first}’s records, and a reminder goes out the day before.</p></div>
  <div class="card sm">${p.addr}<br><a href="tel:${p.phone.replace(/\D/g,"")}" style="color:var(--ac);font-weight:700">${p.phone}</a></div>
  <button class="btn full" data-a="close">Done</button><div style="height:8px"></div><button class="btn sec2 full" data-tab="care">See the calendar</button>`);
};
(S.appts||[]).forEach(e=>D.cal.push(e));D.cal.sort((a,c)=>a.d<c.d?-1:a.d>c.d?1:0);
const SP_BASE=D.cal.filter(e=>!e.sp).length;
function spReset(){S.appts=[];for(let i=D.cal.length-1;i>=0;i--)if(D.cal[i].sp)D.cal.splice(i,1)}

/* claim */
function claimSheet(i){const c=D.claims[i],m=M[c.who];openSheet(shHead("Bill explained")+`<div class="card"><div class="row">${av(m)}<div><div class="b">${c.ti}</div><div class="sm mut">${m.first} · ${c.d}, 2026</div></div></div>
<div class="sm" style="margin-top:12px;display:grid;gap:7px"><div class="between"><span class="mut">Hospital billed</span><b>${money(c.b)}</b></div><div class="between"><span class="mut">Anthem discount</span><b>−${money(c.b*.38)}</b></div><div class="between"><span class="mut">Anthem paid</span><b>${money(c.b*.62-c.y)}</b></div><div class="between" style="border-top:1px solid var(--line);padding-top:8px"><span class="b">You owe</span><b style="font-size:18px;color:${c.y?"var(--warn)":"var(--ok)"}">${money(c.y)}</b></div></div></div>
<div class="card sm">${c.y?`This counted toward ${m.first}’s $7,200 max. ${c.who==="colin"?"After this, the family reached its $14,400 max.":"After this, "+m.first+"’s own max was met."}`:"Your family met its $14,400 out-of-pocket max on Feb 12, so this is covered in full. If the hospital sends a bill, don’t pay it. Tap below and we’ll dispute it."}</div>
${c.y?"":`<button class="btn sec2 full" data-a="close">Got it</button>`}`)}

/* event */
function evSheet(i){const e=D.cal[i],m=M[e.who];
  if(e.kind==="jerry")return A.checkin();
  if(e.kind==="rx")return A["rx-ready"]();
  openSheet(shHead(e.ti)+`<div class="card"><div class="row">${av(m)}<div><div class="b">${m.name}</div><div class="sm mut">${fmtD(e.d)} · ${e.t}</div></div></div><div class="sm" style="margin-top:12px;display:grid;gap:7px"><div class="between"><span class="mut">Where</span><b style="text-align:right">${e.place}</b></div><div class="between"><span class="mut">Cost</span><b style="color:${e.cost==="$0"?"var(--ok)":"var(--warn)"}">${e.cost}</b></div>${e.note?`<div class="mut">${e.note}</div>`:""}</div></div>
  <div class="card tight list"><div class="li"><span style="color:var(--ok)">${I("check",18,3)}</span><div class="grow"><div class="t">Check-in forms filled out</div><div class="d">From insurance, CVS and MyChart</div></div></div><div class="li"><span style="color:var(--ok)">${I("check",18,3)}</span><div class="grow"><div class="t">Coverage checked with ${m.plan==="medicare"?"Medicare":"Anthem"}</div><div class="d">${e.cost==="$0"?"Nothing due":"Estimate based on your deductible"}</div></div></div><div class="li"><span style="color:${e.who==="christian"&&!S.sent?"var(--warn)":"var(--ok)"}">${I(e.who==="christian"&&!S.sent?"alert":"check",18,2.6)}</span><div class="grow"><div class="t">Summary for the doctor</div><div class="d">${e.who==="christian"?(S.sent?"Sent to Dr. Patel":"Ready to send"):"Sent automatically the day before"}</div></div></div></div>
  ${e.who==="christian"&&!S.sent?`<button class="btn full" data-a="summary">${I("send",17)} Send summary to Dr. Patel</button><div style="height:8px"></div>`:""}${e.kind==="video"?`<button class="btn full" data-a="close">${I("vid",17)} Join video visit (opens 10 min before)</button>`:`<button class="btn sec2 full" data-a="close">${I("car",17)} Directions</button>`}`)}

/* rx detail */
function rxSheet(i){const r=D.rx[i],m=M[r.who];if(r.st[1]==="bad"&&!S.picked)return A["rx-ready"]();
  openSheet(shHead(r.n)+`<div class="card"><div class="row">${av(m)}<div><div class="b">For ${m.first}</div><div class="sm mut">${r.how}</div></div></div><div class="sm" style="margin-top:12px;display:grid;gap:7px"><div class="between"><span class="mut">From</span><b>${r.src}</b></div><div class="between"><span class="mut">Status</span><b>${S.refills[i]?"Refill sent to CVS":r.st[0]}</b></div><div class="between"><span class="mut">Cost</span><b>${r.cost}</b></div>${r.note?`<div class="mut">${r.note}</div>`:""}</div></div>
  ${r.past||r.src.startsWith("Hospital")?`<button class="btn sec2 full" data-a="close">Close</button>`:`<button class="btn full" data-rf="${i}" ${S.refills[i]?"disabled":""}>${S.refills[i]?"Refill requested":"Request refill at CVS"}</button><div style="height:8px"></div><button class="btn sec2 full" data-a="close">Set a reminder</button>`}`)}

/* render */
function render(anim){
  let v;
  const top=S.stack[S.stack.length-1];
  if(top&&top.m)v=member(top.m);
  else v={home,fam:family,care,meds,wallet}[S.tab]();
  $("#top").innerHTML=v[0];const sc=$("#screen");sc.innerHTML=v[1];
  if(anim){sc.classList.remove("anim");void sc.offsetWidth;sc.classList.add("anim");sc.scrollTop=0}
  renderTabs();
}
$("#screen").addEventListener("scroll",e=>$("#top").classList.toggle("scrolled",e.target.scrollTop>4),{passive:true});

document.addEventListener("click",e=>{
  const t=e.target.closest("[data-a],[data-tab],[data-m],[data-ev],[data-rx],[data-cl],[data-seg],[data-cf],[data-ci],[data-bw],[data-bs],[data-bm],[data-rf],[data-sp],[data-sx],[data-sw],[data-ss],[data-svt]");if(!t)return;
  const d=t.dataset;
  if(d.tab){closeSheet();go(d.tab);return}
  if(d.m){closeSheet();if(d.m==="christian")S.seg=S.seg||"over";push({m:d.m});return}
  if(d.ev){evSheet(+d.ev);return}
  if(d.rx){rxSheet(+d.rx);return}
  if(d.cl){claimSheet(+d.cl);return}
  if(d.seg){S.seg=d.seg;render();$("#screen").scrollTop=0;return}
  if(d.cf){S.calF=d.cf;render();return}
  if(d.ci){const [k,v]=d.ci.split(":");S.ci[k]=k==="p"?+v:v;const st=sheet.scrollTop;ciRender();sheet.scrollTop=st;return}
  if(d.bw){S.bk.who=d.bw;const st=sheet.scrollTop;bkRender();sheet.scrollTop=st;return}
  if(d.bm){S.bk.mode=d.bm;S.bk.slot=null;const st=sheet.scrollTop;bkRender();sheet.scrollTop=st;return}
  if(d.bs){S.bk.slot=+d.bs;const st=sheet.scrollTop;bkRender();sheet.scrollTop=st;return}
  if(d.sp){spList(d.sp);return}
  if(d.sx){S.sx={k:S.spk,i:+d.sx,who:SP_WHO[S.spk]||"chris",vt:"New patient",slot:null};spBook();return}
  if(d.sw){S.sx.who=d.sw;const st=sheet.scrollTop;spBook();sheet.scrollTop=st;return}
  if(d.svt){S.sx.vt=d.svt;const st=sheet.scrollTop;spBook();sheet.scrollTop=st;return}
  if(d.ss){S.sx.slot=+d.ss;const st=sheet.scrollTop;spBook();sheet.scrollTop=st;return}
  if(d.rf){S.refills[+d.rf]=1;save();closeSheet();render();toast("Refill sent to CVS · ready tomorrow");return}
  if(d.a&&A[d.a])A[d.a]();
});

/* reset demo: long-press the greeting */
let lp;document.addEventListener("touchstart",e=>{if(e.target.closest(".top h1")){lp=setTimeout(()=>{localStorage.removeItem("ccFamS");Object.assign(S,{checked:false,picked:false,refills:{},sent:false,booked:null,seg:"over"});spReset();render();toast("Demo reset")},900)}},{passive:true});
document.addEventListener("touchend",()=>clearTimeout(lp),{passive:true});
document.addEventListener("dblclick",e=>{if(e.target.closest(".top h1")){localStorage.removeItem("ccFamS");Object.assign(S,{checked:false,picked:false,refills:{},sent:false,booked:null,seg:"over"});spReset();render();toast("Demo reset")}});

/* gate (code shared with the main demo, remembered on this phone) */
const H="98c91784bc8c4b5d4ef2840ade44c3084ef4989f9596ee36b98ce1201eebb8fe";
const okd=()=>{try{return localStorage.getItem("ccFamOK")==="1"||localStorage.getItem("ocDoc")==="1"||sessionStorage.getItem("ocOK")==="1"}catch(e){return false}};
async function sha(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}
const qs=new URLSearchParams(location.search).get("code");
async function boot(){
  if(qs&&await sha(qs.trim().toUpperCase())===H){try{localStorage.setItem("ccFamOK","1")}catch(e){}history.replaceState(null,"",location.pathname)}
  if(okd()){render(true);return}
  const g=$("#gate");g.hidden=false;
  $("#gateForm").onsubmit=async ev=>{ev.preventDefault();const v=$("#gateIn").value.trim().toUpperCase();
    if(await sha(v)===H){try{localStorage.setItem("ccFamOK","1")}catch(e){}g.hidden=true;render(true)}else $("#gateErr").textContent="That code isn’t valid."};
}
boot();
})();
