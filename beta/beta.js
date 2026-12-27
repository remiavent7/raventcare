/* CollectCare private beta. Talks only to the Ravent Care Supabase project.
   All access rules are enforced by the database (row-level security); this file is just the interface. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BUCKET = 'family-files';
  const IDLE_MIN = 20;
  // In the iPhone app the page is served from capacitor://localhost, so links that leave the app point to the website.
  const NAT = (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) ? window.Capacitor.Plugins : null;
  const WEB = location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : 'https://collectmycare.com/beta/';
  const LOCK_AFTER_MS = 60000;
  const TOUCH = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  const KINDS = {
    insurance: { label: 'Insurance', one: 'insurance plan', fields: [['plan', 'Plan name', 'text', 1], ['type', 'Type (medical, dental, vision, Medicare)'], ['member_id', 'Member ID'], ['group', 'Group number'], ['phone', 'Member services phone', 'tel'],
      ['holder_name', 'Policyholder\u2019s full name, if it\u2019s someone else'], ['holder_dob', 'Policyholder\u2019s date of birth, if someone else', 'date'],
      ['_h1', 'Your costs this plan year (from your plan\u2019s website, app or Summary of Benefits)', 'head'], ['ded', 'Deductible ($)', 'money'], ['ded_met', 'Deductible met so far ($)', 'money'], ['oop', 'Out-of-pocket maximum ($)', 'money'], ['oop_met', 'Out-of-pocket spent so far ($)', 'money'], ['as_of', 'Amounts as of', 'date'], ['year_start', 'Plan year starts', 'date'],
      ['_h2', 'What you pay per visit (copay, or coinsurance like 20%)', 'head'], ['c_pcp', 'Primary care visit'], ['c_spec', 'Specialist visit'], ['c_urgent', 'Urgent care'], ['c_er', 'Emergency room'], ['c_tele', 'Video visit'], ['c_rx', 'Generic prescription'], ['c_ther', 'Therapy or counseling'], ['coins', 'Coinsurance after deductible (e.g. 20%)'],
      ['_h3', 'Health savings', 'head'], ['hsa', 'HSA or FSA balance ($)', 'money'], ['notes', 'Notes', 'area']],
      t: d => d.plan, s: d => [d.type, d.member_id && 'ID ' + d.member_id, d.group && 'Group ' + d.group, d.phone, d.notes] },
    doctor: { label: 'Doctors and care team', one: 'doctor', fields: [['name', 'Name', 'text', 1], ['specialty', 'Specialty'], ['practice', 'Practice or hospital'], ['phone', 'Phone', 'tel'], ['portal', 'Patient portal (e.g. MyChart at Cedars-Sinai)'], ['network', 'Network status (what your plan said)', 'select', 0, [['', 'Not checked yet'], ['in', 'In network'], ['out', 'Out of network']]], ['network_on', 'Date your plan said it', 'date'], ['npi', 'NPI number'], ['notes', 'Notes', 'area']], t: d => d.name, s: d => [d.specialty, d.practice, d.phone, d.portal, netLine(d), d.notes] },
    medication: { label: 'Medications', one: 'medication', fields: [['name', 'Medication', 'text', 1], ['dose', 'Dose'], ['how', 'How often'], ['prescriber', 'Prescribed by'], ['pharmacy', 'Pharmacy'], ['notes', 'Notes', 'area']], t: d => [d.name, d.dose].filter(Boolean).join(' '), s: d => [d.how, d.prescriber && 'By ' + d.prescriber, d.pharmacy, d.notes] },
    allergy: { label: 'Allergies', one: 'allergy', fields: [['name', 'Allergic to', 'text', 1], ['reaction', 'Reaction'], ['severity', 'Severity', 'select', 0, ['', 'Mild', 'Moderate', 'Severe']]], t: d => d.name, s: d => [d.reaction, d.severity] },
    condition: { label: 'Conditions', one: 'condition', fields: [['name', 'Condition', 'text', 1], ['since', 'Since'], ['notes', 'Notes', 'area']], t: d => d.name, s: d => [d.since && 'Since ' + d.since, d.notes] },
    vaccine: { label: 'Vaccines', one: 'vaccine', fields: [['name', 'Vaccine', 'text', 1], ['date', 'Date', 'date'], ['where', 'Where']], t: d => d.name, s: d => [d.date, d.where] },
    visit: { label: 'Visits and appointments', one: 'visit', fields: [['date', 'Date', 'date', 1], ['time', 'Time (for appointments)', 'time'], ['with', 'With'], ['where', 'Where'], ['reason', 'Reason'], ['billed', 'Billed by the provider ($)', 'money'], ['paid', 'You paid ($)', 'money'], ['notes', 'Notes', 'area']], t: d => [d.date, d.with].filter(Boolean).join(' · '), s: d => [d.reason, (d.billed || d.paid) ? [d.billed && 'Billed ' + usd(d.billed), d.paid && 'You paid ' + usd(d.paid)].filter(Boolean).join(' · ') : '', d.notes], sort: (a, b) => String(b.data.date || '').localeCompare(String(a.data.date || '')) },
    note: { label: 'Notes', one: 'note', fields: [['title', 'Title', 'text', 1], ['text', 'Note', 'area']], t: d => d.title, s: d => [d.text] }
  };
  const ORDER = ['insurance', 'doctor', 'medication', 'allergy', 'condition', 'vaccine', 'visit', 'note'];
  const REL = { self: 'Me', spouse: 'Spouse', partner: 'Partner', child: 'Child', parent: 'Parent', sibling: 'Sibling', other: 'Other' };

  let sb, user = null, isAdmin = false, members = [], items = [], docs = [], cur = null, idleT = null;

  // ---------- helpers ----------
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); }
  function authMsg(m, bad = true) { const e = $('#authMsg'); e.textContent = m || ''; e.className = 'msg ' + (m ? (bad ? 'bad' : 'ok') : ''); }
  function show(v) { $$('.view').forEach(x => x.hidden = true); $('#v' + v[0].toUpperCase() + v.slice(1)).hidden = false; $$('#nav .lnk[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v)); $$('#dsk [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v)); $$('#dnav a').forEach((a, i) => a.classList.toggle('on', v === 'family' && i === 0)); document.body.classList.toggle('dsk-on', !!user && v !== 'auth' && v !== 'setup'); window.scrollTo(0, 0); }
  function busy(btn, on) { if (btn) btn.disabled = on; }
  function fmt(ts) { try { return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ts; } }
  function num(v) { const n = parseFloat(String(v == null ? '' : v).replace(/[$,]/g, '')); return isFinite(n) ? n : null; }
  function usd(v) { const n = num(v); return n == null ? '' : '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function first(n) { return String(n || '').split(' ')[0]; }
  async function log(action, detail) { if (!user) return; try { await sb.from('activity').insert({ action, detail: (detail || '').slice(0, 300) }); } catch (e) { } }
  function fail(e) { console.error(e); toast((e && e.message) ? 'Something went wrong: ' + e.message : 'Something went wrong. Please try again.'); }

  // Generic dialog form. fields: [key,label,type,required,options]
  function ask(title, fields, vals = {}, okText = 'Save', intro = '') {
    return new Promise(res => {
      const d = $('#dlg'), f = $('#dlgForm');
      f.innerHTML = `<h2>${esc(title)}</h2>${intro ? `<p class="mut small">${intro}</p>` : ''}` + fields.map(([k, l, t = 'text', req, opts]) => {
        const v = vals[k] == null ? '' : vals[k];
        const r = req ? ' required' : '';
        if (t === 'head') return `<p class="fh">${esc(l)}</p>`;
        if (t === 'money') return `<label>${esc(l)}<input type="text" inputmode="decimal" name="${k}" value="${esc(v)}" maxlength="12" pattern="[$]?[0-9,]*[.]?[0-9]{0,2}"${r}></label>`;
        if (t === 'area') return `<label>${esc(l)}<textarea name="${k}" maxlength="4000"${r}>${esc(v)}</textarea></label>`;
        if (t === 'select') return `<label>${esc(l)}<select name="${k}"${r}>${opts.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o || 'Choose']; return `<option value="${esc(ov)}"${String(ov) === String(v) ? ' selected' : ''}>${esc(ol)}</option>`; }).join('')}</select></label>`;
        return `<label>${esc(l)}<input type="${t}" name="${k}" value="${esc(v)}" maxlength="300"${r}></label>`;
      }).join('') + `<div class="drow"><button class="btn ghost" value="cancel" formnovalidate>Cancel</button><button class="btn" value="ok">${esc(okText)}</button></div>`;
      const done = () => { d.removeEventListener('close', done); if (d.returnValue !== 'ok') return res(null); const o = {}; fields.forEach(([k, l, t]) => { if (t === 'head') return; const el = f.elements[k]; o[k] = el ? el.value.trim() : ''; if (t === 'money' && o[k]) o[k] = o[k].replace(/[$,]/g, ''); }); res(o); };
      d.returnValue = ''; d.addEventListener('close', done); d.showModal();
      const fi = f.querySelector('input,textarea,select'); if (fi) fi.focus();
    });
  }
  function confirmBox(title, text, okText = 'Delete', typed) {
    return ask(title, typed ? [['typed', `Type ${typed} to confirm`, 'text', 1]] : [], {}, okText, esc(text)).then(v => v && (!typed || v.typed === typed));
  }

  // ---------- idle sign-out ----------
  function resetIdle() { clearTimeout(idleT); if (user) idleT = setTimeout(async () => { await sb.auth.signOut(); authMsg('You were signed out after ' + IDLE_MIN + ' minutes without activity.', false); }, IDLE_MIN * 60000); }
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(e => addEventListener(e, resetIdle, { passive: true }));

  // ---------- auth ----------
  function authTab(t) {
    $$('.seg .chip').forEach(c => c.classList.toggle('on', c.dataset.tab === t));
    $('#fIn').hidden = t !== 'in'; $('#fUp').hidden = t !== 'up'; $('#fMfa').hidden = t !== 'mfa'; $('#fReset').hidden = t !== 'reset';
    $('.seg').hidden = t === 'mfa' || t === 'reset';
    authMsg('');
  }
  async function needsMfa() {
    const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return false;
    return data.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  }
  async function enter(session) {
    user = session ? session.user : null;
    if (!user) { $('#nav').hidden = true; show('auth'); return; }
    if (await needsMfa()) { $('#nav').hidden = true; show('auth'); authTab('mfa'); return; }
    if (NAT && localStorage.getItem('cc_faceid') === '1' && !unlockedOnce) { lockUi(); if (!await unlock()) return; }
    $('#nav').hidden = false; resetIdle();
    const a = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
    isAdmin = !!(a.data); $('#navAdmin').hidden = !isAdmin;
    await loadAll(); show('family');
    if (new URLSearchParams(location.search).get('urgent') === '1') { history.replaceState(null, '', location.pathname); setTimeout(() => { const b = $('#qaRow [data-act="qUrgent"]'); if (b) b.click(); }, 50); }
  }

  function initAuthForms() {
    $$('.seg .chip').forEach(c => c.addEventListener('click', () => authTab(c.dataset.tab)));
    const inv = new URLSearchParams(location.search).get('invite');
    if (inv) { authTab('up'); $('#fUp').elements.code.value = inv.toUpperCase(); }

    $('#fIn').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('.btn'); busy(b, 1); authMsg('');
      const { data, error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      busy(b, 0);
      if (error) return authMsg(/confirm/i.test(error.message) ? 'Please confirm your email first. Check your inbox for the link.' : 'That email and password don\u2019t match. Try again or reset your password.');
      f.reset(); await enter(data.session); if (user) log('Signed in');
    });

    $('#fUp').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('.btn'); busy(b, 1); authMsg('');
      const code = f.code.value.trim().toUpperCase(), email = f.email.value.trim();
      try {
        const ok = await sb.rpc('check_invite', { p_code: code, p_email: email });
        if (ok.error) throw ok.error;
        if (!ok.data) { busy(b, 0); return authMsg('That invite code isn\u2019t valid, has expired or is for a different email address.'); }
        const { data, error } = await sb.auth.signUp({ email, password: f.password.value, options: { data: { invite_code: code, display_name: f.name.value.trim(), beta_terms: 'accepted' }, emailRedirectTo: WEB } });
        busy(b, 0);
        if (error) return authMsg(/database error|invite/i.test(error.message) ? 'That invite code couldn\u2019t be used. Ask the person who invited you for a new one.' : error.message);
        if (data.session) { f.reset(); return enter(data.session); }
        f.reset(); authTab('in'); authMsg('Almost done. We sent a confirmation link to ' + email + '. Open it, then sign in here.', false);
      } catch (err) { busy(b, 0); authMsg('Could not create the account: ' + (err.message || err)); }
    });

    $('#forgot').addEventListener('click', async () => {
      const email = $('#fIn').elements.email.value.trim();
      if (!email) return authMsg('Enter your email above, then select Forgot password.');
      await sb.auth.resetPasswordForEmail(email, { redirectTo: WEB });
      authMsg('If that email has an account, a reset link is on its way.', false);
    });

    $('#fMfa').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('.btn'); busy(b, 1);
      const fs = await sb.auth.mfa.listFactors(); const fac = fs.data && fs.data.totp && fs.data.totp[0];
      const r = fac ? await sb.auth.mfa.challengeAndVerify({ factorId: fac.id, code: f.code.value.trim() }) : { error: { message: 'No authenticator set up' } };
      busy(b, 0);
      if (r.error) return authMsg('That code didn\u2019t work. Check the time on your phone and try the newest code.');
      f.reset(); const s = await sb.auth.getSession(); await enter(s.data.session); log('Signed in with two-step verification');
    });

    $('#fReset').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target;
      const { error } = await sb.auth.updateUser({ password: f.password.value });
      if (error) return authMsg(error.message);
      recovering = false; f.reset(); log('Changed password'); const s = await sb.auth.getSession(); await enter(s.data.session); toast('Password updated');
    });

    $('#signOut').addEventListener('click', async () => { await log('Signed out'); await sb.auth.signOut(); });
  }

  // ---------- data ----------
  async function loadAll() {
    const [m, i, d] = await Promise.all([
      sb.from('members').select('*').order('created_at'),
      sb.from('items').select('*').order('created_at'),
      sb.from('documents').select('*').order('created_at', { ascending: false })
    ]);
    if (m.error || i.error || d.error) return fail(m.error || i.error || d.error);
    members = m.data; items = i.data; docs = d.data;
    if (!cur || !members.find(x => x.id === cur)) cur = members[0] ? members[0].id : null;
    renderFamily();
  }

  // Layout matches the sample-data demo (app.html): context line, big title, insurance card, family tiles, year at a glance.
  function ageOf(m) { return m && m.birth_date ? Math.floor((Date.now() - new Date(m.birth_date + 'T00:00:00')) / 31557600000) : null; }
  function famName() {
    const me = members.find(x => x.relationship === 'self'), n = (me && me.full_name) || (user.user_metadata || {}).display_name || '';
    const parts = String(n).trim().split(/\s+/); return parts.length > 1 ? parts[parts.length - 1] : '';
  }
  function initials(n) { const p = String(n || '').trim().split(/\s+/); return ((p[0] || '')[0] || '?').toUpperCase() + (p.length > 1 ? (p[p.length - 1][0] || '').toUpperCase() : ''); }
  function primaryIns(mi) { const ins = mi.filter(x => x.kind === 'insurance'); return ins.find(x => num(x.data.ded) != null || num(x.data.oop) != null) || ins.find(x => !/dental|vision/i.test(x.data.type || '')) || ins[0] || null; }
  function planYear(d) {
    const now = new Date(); let st = d && d.year_start ? new Date(d.year_start + 'T00:00:00') : new Date(now.getFullYear(), 0, 1);
    if (isNaN(st)) st = new Date(now.getFullYear(), 0, 1);
    while (new Date(st.getFullYear() + 1, st.getMonth(), st.getDate()) <= now) st = new Date(st.getFullYear() + 1, st.getMonth(), st.getDate());
    const end = new Date(st.getFullYear() + 1, st.getMonth(), st.getDate());
    return { year: st.getMonth() === 0 && st.getDate() === 1 ? st.getFullYear() : st.getFullYear() + '\u2013' + String(end.getFullYear()).slice(2), end, left: Math.max(0, Math.ceil((end - now) / 864e5)) };
  }
  // Home address lives in the account's own profile (auth user metadata), like the demo family's home in Long Beach.
  function home() { const h = (user && user.user_metadata || {}).home; return h && /^\d{5}$/.test(h.zip || '') ? h : null; }
  function homeCity(h) { return [h.city, [h.state, h.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '); }
  function homeFull(h) { return [h.line1, homeCity(h)].filter(Boolean).join(', '); }
  async function editHome() {
    const h = home() || {};
    const v = await ask('Home address', [['line1', 'Street address'], ['city', 'City'], ['state', 'State (2 letters)'], ['zip', 'ZIP code', 'text', 1]], h, 'Save',
      'Care searches, nearest urgent care and distances start from your home ZIP code. Only you can see this.');
    if (!v) return;
    const zip = String(v.zip || '').trim().slice(0, 5);
    if (!/^\d{5}$/.test(zip)) return toast('Enter a 5-digit ZIP code');
    const g = (await zf(zip.slice(0, 3)))[zip];
    if (!g) return toast('We couldn\u2019t find ZIP code ' + zip + '. Check the number and try again.');
    const nh = { line1: String(v.line1 || '').trim().slice(0, 120), city: String(v.city || '').trim().slice(0, 60) || tc(g[2]), state: (String(v.state || '').trim().slice(0, 2) || g[3]).toUpperCase(), zip, lat: g[0], lng: g[1] };
    const r = await sb.auth.updateUser({ data: { home: nh } }); if (r.error) return fail(r.error);
    user = r.data.user; localStorage.setItem('cc_zip', zip); NEAR.k = null;
    log('Updated home address', nh.city + ', ' + nh.state); toast('Home address saved');
    renderFamily(); if (!$('#vSettings').hidden) renderSettings();
  }
  function renderHomeLn() {
    const h = home(), el = $('#homeLn'); if (!el) return;
    el.innerHTML = h ? `<span class="hpill">${ICO.home}Home \u00b7 ${esc(homeFull(h))}</span> <button class="lnk small" data-act="editHome">Change</button>`
      : `<button class="hpill add" data-act="editHome">${ICO.home}Add your home address</button> <span class="mut small">so care searches start from home</span>`;
  }

  // Jerry, the health bot. Notes stay in this browser (see jerry-core.js); the dashboard only reads them for the 7-day dots.
  const FEELW = [null, 'bad', 'not great', 'okay', 'good', 'great'];
  function jerryData(id) { try { return JSON.parse(localStorage.getItem('ccJB:v1:' + id) || 'null') || { entries: [] }; } catch (e) { return { entries: [] }; } }
  function jerryCard(m) {
    const f = first(m.full_name), D = jerryData(m.id), by = {}, q = '?m=' + encodeURIComponent(m.id);
    (D.entries || []).forEach(e => { (by[e.date] = by[e.date] || []).push(e.feel); });
    const avg = v => v ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : 0;
    const today = avg(by[localDay()]);
    let dots = ''; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const a = avg(by[localDay(d)]); dots += `<i class="${a ? 'f' + a : ''}" title="${d.toLocaleDateString('en-US', { weekday: 'short' })}${a ? ': ' + FEELW[a] : ''}"></i>`; }
    const n = (D.entries || []).length;
    const msg = today ? `${esc(f)} checked in today: feeling ${FEELW[today]}.` : `How is ${esc(f)} feeling today?`;
    return `<div class="card jerry" id="s-jerry"><a class="jbot" href="jerry.html${q}" aria-label="Check in with Jerry"><img src="bot.svg" alt="" width="84" height="84"></a>
      <div class="jt"><span class="eyebrow">Jerry \u00b7 private daily notes</span><b>${msg}</b><div class="jd" aria-label="Last 7 days">${dots}</div>
      <p class="mut xs">${n ? n + ' note' + (n === 1 ? '' : 's') + ' on this device. ' : ''}A minute a day. Before a visit, Jerry turns the notes into a one-page summary for the doctor. Notes stay on this device.</p></div>
      <div class="ja"><a class="btn" href="jerry.html${q}">${today ? 'Add a note' : 'Check in with Jerry'}</a><a class="btn ghost" href="jerry-summary.html${q}">Visit summary</a></div></div>`;
  }

  // Closest urgent care to the family's home, from the national NPI registry (cached per ZIP for this tab).
  const NEAR = { k: null, list: null };
  function nearCard() {
    const h = home();
    if (!h) return `<div class="card nearc" id="s-near"><div class="fh2"><h2>Care near home</h2></div><p class="mut small">Add your home address and CollectCare will show the closest urgent care and start every doctor search from home, the way the sample family\u2019s dashboard works.</p><button class="btn sm" data-act="editHome">Add home address</button></div>`;
    return `<div class="card nearc" id="s-near"><div class="fh2"><h2>Closest urgent care to home</h2><span class="mut small">${esc(homeCity(h))} \u00b7 <button class="lnk small" data-act="qUrgent">See all and map distance</button></span></div><div id="nearList"><p class="mut small">Looking near home\u2026</p></div><p class="mut xs">Licensed urgent care clinics from the national NPI registry, by distance from your home ZIP code. Call ahead and confirm the clinic is in your plan\u2019s network. In an emergency call 911.</p></div>`;
  }
  async function loadNear() {
    const h = home(), el = $('#nearList'); if (!h || !el) return;
    const k = h.zip;
    const draw = L => { const e2 = $('#nearList'); if (!e2) return; e2.innerHTML = L.length ? '<div class="nl">' + L.slice(0, 3).map(p => `<div class="ni"><b>${esc(p.name)}</b><span class="mut small">${esc(p.addr)}</span><span class="small"><b>${p.d < 0.1 ? 'under 0.1' : p.d.toFixed(1)} mi</b>${p.tel ? ` \u00b7 <a class="lnk small" href="tel:+1${p.tel}">${esc(niceTel(p.tel))}</a>` : ''} \u00b7 <a class="lnk small" href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(homeFull(h))}&destination=${encodeURIComponent(p.addr)}" target="_blank" rel="noopener">Directions</a></span></div>`).join('') + '</div>' : '<p class="mut small">No urgent care clinics found within 25 miles of home.</p>'; };
    if (NEAR.k === k && NEAR.list) return draw(NEAR.list);
    try { const c = sessionStorage.getItem('cc_near_' + k); if (c) { NEAR.k = k; NEAR.list = JSON.parse(c); return draw(NEAR.list); } } catch (e) { }
    try {
      const r = await searchCare('urgent', k, 25);
      NEAR.k = k; NEAR.list = r.list.slice(0, 6).map(x => provOf(x, CARE.urgent[3] === 'org'));
      try { sessionStorage.setItem('cc_near_' + k, JSON.stringify(NEAR.list)); } catch (e) { }
      draw(NEAR.list);
    } catch (e) { const e2 = $('#nearList'); if (e2) e2.innerHTML = '<p class="mut small">The national provider registry didn\u2019t respond. Try again in a moment.</p>'; }
  }
  // Check-in QR: plain text the front desk can read with any phone camera. Nothing goes through a server.
  function qrText(m, withMeds) {
    const mi = items.filter(x => x.member_id === m.id), p = primaryIns(mi), d = p ? p.data : {}, h = home();
    const L = ['CollectCare check-in', 'Name: ' + String(m.full_name).toUpperCase()];
    if (m.birth_date) L.push('DOB: ' + m.birth_date);
    if (p) { L.push('Insurance: ' + [d.payer_name && (d.plan || '').indexOf(d.payer_name) < 0 ? d.payer_name : '', d.plan].filter(Boolean).join(' ')); if (d.member_id) L.push('Member ID: ' + d.member_id); if (d.group) L.push('Group: ' + d.group); if (d.holder_name) L.push('Subscriber: ' + d.holder_name + (d.holder_dob ? ' (DOB ' + d.holder_dob + ')' : '')); if (d.phone) L.push('Member services: ' + d.phone); }
    if (h && h.line1) L.push('Address: ' + homeFull(h));
    if (withMeds) {
      const al = mi.filter(x => x.kind === 'allergy').map(x => x.data.name + (x.data.reaction ? ' (' + x.data.reaction + ')' : ''));
      const md = mi.filter(x => x.kind === 'medication').map(x => [x.data.name, x.data.dose].filter(Boolean).join(' '));
      L.push('Allergies: ' + (al.length ? al.join('; ') : 'none listed'));
      L.push('Medications: ' + (md.length ? md.join('; ') : 'none listed'));
    }
    return L.join('\n');
  }
  function showQR(m, withMeds) {
    const t = qrText(m, withMeds), q = qrcode(0, 'M'); q.addData(t, 'Byte'); q.make();
    const appt = upcoming(m)[0];
    const d = $('#qrDlg');
    d.innerHTML = `<div class="fdh"><div><h2>Check in \u00b7 ${esc(m.full_name)}</h2><p class="mut small">Show this code at the front desk. Any phone camera can read it. It holds only what\u2019s listed below.</p></div><button class="lnk" data-q="close">Close</button></div>
      <div class="qrbox">${q.createSvgTag({ cellSize: 5, margin: 2, scalable: true })}</div>
      ${appt ? `<div class="prov"><b>Next appointment: ${esc(apptWhen(appt))}</b><div class="mut small">${esc([appt.data.with, appt.data.reason].filter(Boolean).join(' \u00b7 '))}</div></div>` : '<div class="prov"><b>Walk-in check-in</b><div class="mut small">No upcoming appointment on file. The code shares your name, date of birth and insurance so the front desk can check you in.</div></div>'}
      <label class="qchk"><input type="checkbox" data-q="meds"${withMeds ? ' checked' : ''}> Include allergies and medications</label>
      <pre class="qrtxt">${esc(t)}</pre>
      <div class="drow"><button class="btn ghost" data-q="copy">Copy as text</button><button class="btn" data-q="close">Done</button></div>`;
    d.onclick = async e => { const b = e.target.closest('[data-q]'); if (!b) { if (e.target === d) d.close(); return; } const a = b.dataset.q;
      if (a === 'close') d.close(); else if (a === 'meds') showQR(m, b.checked); else if (a === 'copy') copy(t, 'Check-in details copied'); };
    if (!d.open) d.showModal(); log('Showed check-in QR', first(m.full_name));
  }

  // Upcoming appointments are visits dated today or later.
  function upcoming(m) { const t = localDay(); return items.filter(x => x.member_id === m.id && x.kind === 'visit' && x.data.date && x.data.date >= t).sort((a, b) => (a.data.date + (a.data.time || '')).localeCompare(b.data.date + (b.data.time || ''))); }
  function apptWhen(a) { const d = new Date(a.data.date + 'T' + (a.data.time || '12:00')); return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + (a.data.time ? ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''); }
  function icsFor(a, m) {
    const d = a.data, pad = n => String(n).padStart(2, '0'), st = new Date(d.date + 'T' + (d.time || '09:00')), en = new Date(st.getTime() + 36e5);
    const f = x => x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + 'T' + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + '00Z';
    const e = s => String(s || '').replace(/[\\,;]/g, c => '\\' + c).replace(/\n/g, '\\n');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CollectCare//Beta//EN', 'BEGIN:VEVENT', 'UID:' + a.id + '@collectmycare.com', 'DTSTAMP:' + f(new Date()), (d.time ? 'DTSTART:' + f(st) : 'DTSTART;VALUE=DATE:' + d.date.replace(/-/g, '')), (d.time ? 'DTEND:' + f(en) : ''), 'SUMMARY:' + e(first(m.full_name) + ': ' + (d.reason || 'Appointment') + (d.with ? ' with ' + d.with : '')), d.where ? 'LOCATION:' + e(d.where) : '', 'DESCRIPTION:' + e('Bring your insurance card. Open CollectCare for the check-in QR code. Two days before: send your Jerry visit summary to the office: ' + location.origin + location.pathname.replace(/[^/]*$/, '') + 'jerry-summary.html?m=' + encodeURIComponent(m.id) + '#send'), 'BEGIN:VALARM', 'TRIGGER:-P2D', 'ACTION:DISPLAY', 'DESCRIPTION:Send your Jerry visit summary to the doctor', 'END:VALARM', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Appointment tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const u = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })), l = document.createElement('a'); l.href = u; l.download = 'appointment-' + d.date + '.ics'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  function apptCard(m) {
    const U = upcoming(m), f = first(m.full_name), q = '?m=' + encodeURIComponent(m.id);
    return `<div class="card apptc" id="s-appts"><div class="fh2"><h2>Upcoming appointments</h2><div class="bkbtns">${isAdmin ? '<button class="btn sm" data-act="bookTest">Book a visit (test)</button>' : ''}<button class="btn ghost sm" data-act="addAppt">Add appointment</button></div></div>` +
      (U.length ? U.map(a => { const dt = new Date(a.data.date + 'T12:00'), jv = jerryData(m.id).visit || {}, sent = jv.sent && jv.sent.for === a.data.date && jv.date === a.data.date, dn = Math.round((new Date(a.data.date + 'T12:00') - new Date(localDay() + 'T12:00')) / 864e5);
        const test = !!a.data.test, nudge = !test && !sent && dn <= 3 ? `<div class="sendnote"><span>Send ${esc(f)}\u2019s Jerry summary so the office has it before the visit.</span><button class="btn sm" data-act="sendSum" data-id="${a.id}">Send to doctor</button></div>` : '';
        return `<div class="ap"><div class="apd"><span>${dt.toLocaleDateString('en-US', { month: 'short' })}</span><b>${dt.getDate()}</b></div><div class="apb">${test ? '<span class="tag bktag">Test \u00b7 not a real visit</span>' : ''}<b>${esc(a.data.reason || 'Appointment')}${a.data.with ? ' \u00b7 ' + esc(a.data.with) : ''}</b><div class="mut small">${esc(apptWhen(a))}${a.data.where ? ' \u00b7 ' + esc(a.data.where) : ''}</div>
        ${nudge}<div class="apa">${test ? `<button class="lnk small" data-act="cancelTest" data-id="${a.id}">Cancel test visit</button></div></div></div>` : `<button class="lnk small" data-act="sendSum" data-id="${a.id}">${sent ? 'Summary sent \u00b7 send update' : 'Send Jerry summary to doctor'}</button><button class="lnk small" data-act="qr">Check-in QR</button><button class="lnk small" data-act="ics" data-id="${a.id}">Add to calendar</button><button class="lnk small" data-act="editItem" data-id="${a.id}">Edit</button></div></div></div>`}`; }).join('')
        : `<p class="mut small">No upcoming appointments for ${esc(f)}. Add one to get a calendar reminder, a check-in QR code and a visit summary from Jerry. Online booking comes later.</p>`) + '</div>';
  }

  // ---------- Test booking (owner account only) ----------
  // Uses NexHealth's demo practice once the server function is on; until then, built-in sample times.
  // The person's name and insurance are shown on screen but are never sent to the demo practice.
  const NEX = !!(window.CC_CONFIG && window.CC_CONFIG.nexhealth);
  const BK_TYPES = [['Primary care visit', 'c_pcp'], ['Specialist visit', 'c_spec'], ['Therapy or counseling', 'c_ther']];
  let bk = null;
  async function callBook(body) {
    const { data, error } = await sb.functions.invoke('booking', { body });
    if (error) { let j = {}; try { j = await error.context.json(); } catch (e) { } throw new Error(j.error || 'The demo practice is not answering right now.'); }
    if (data && data.error) throw new Error(data.error);
    return data || {};
  }
  function sampleSlots() {
    const P = [{ id: 'a', name: 'Dr. Sample Lee' }, { id: 'b', name: 'Dr. Sample Rivera' }], S = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (let n = 0; n < 7;) {
      d.setDate(d.getDate() + 1); if (d.getDay() % 6 === 0) continue;
      P.forEach((p, i) => (i ? [[10, 0], [13, 30], [15, 0]] : [[9, 0], [9, 30], [11, 0], [14, 0], [16, 30]]).forEach(([h, mi], k) => {
        if ((n + k + i) % 4 === 3) return; // leave some times taken, like a real calendar
        const st = new Date(d); st.setHours(h, mi); S.push({ time: st.toISOString(), end_time: new Date(st.getTime() + 18e5).toISOString(), provider_id: p.id });
      })); n++;
    }
    return { practice: 'CollectCare Sample Practice', providers: P, slots: S };
  }
  async function openBook(m) {
    const p = primaryIns(items.filter(x => x.member_id === m.id));
    bk = { m, ins: p, type: 0, prov: null, day: null, slot: null, step: 1, busy: false };
    const d = $('#bookDlg'); d.innerHTML = '<p class="mut" role="status">Finding open times\u2026</p>'; d.showModal();
    try { Object.assign(bk, NEX ? await callBook({ action: 'slots' }) : sampleSlots()); } catch (e) { bk = null; d.innerHTML = `<div class="fdh"><h2>Booking test</h2><button class="lnk" data-bk="close">Close</button></div><p class="mut">${esc(e.message)}</p>`; return; }
    bk.prov = (bk.providers[0] || {}).id; drawBook();
  }
  const bkTime = s => new Date(s.time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const bkDay = s => new Date(s.time).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  function bkIns() {
    if (!bk.ins) return `<div class="bkins"><b>No insurance saved for ${esc(first(bk.m.full_name))}</b><span class="mut small">You can still finish the test.</span></div>`;
    const d = bk.ins.data, c = d[BK_TYPES[bk.type][1]];
    const st = d.coverage === 'active' ? '<span class="tag ok">Active' + (checkedOn(d) ? ' \u00b7 checked ' + esc(checkedOn(d)) : '') + '</span>' : '';
    return `<div class="bkins"><div class="bkih"><b>${esc(d.payer_name || d.plan || 'Your insurance')}</b>${st}</div><span class="mut small">${esc([d.payer_name && d.plan !== d.payer_name ? d.plan : '', d.member_id ? 'Member ID ending ' + String(d.member_id).replace(/[^a-z0-9]/gi, '').slice(-4) : ''].filter(Boolean).join(' \u00b7 '))}</span><span class="small">${c ? 'Your plan lists <b>' + esc(c) + '</b> for this type of visit.' : 'No cost is saved for this type of visit.'}</span></div>`;
  }
  function drawBook() {
    const d = $('#bookDlg'), prov = bk.providers.find(x => x.id === bk.prov) || {}, mine = bk.slots.filter(s => s.provider_id === bk.prov);
    const days = [...new Set(mine.map(s => localDay(s.time)))]; if (!days.includes(bk.day)) bk.day = days[0] || null;
    const T = ['Pick a time', 'Review your visit', 'Test visit booked'][bk.step - 1];
    let h = `<div class="fdh"><div><h2 tabindex="-1">${T}</h2><p class="mut small">For ${esc(first(bk.m.full_name))} \u00b7 ${esc(bk.practice)}</p></div><button class="lnk" data-bk="close">Close</button></div>
      <p class="bknote"><b>Test only.</b> ${NEX ? 'NexHealth\u2019s demo practice. No real office will see this visit.' + (bk.sampled ? ' The demo calendar had no open times, so these times are samples.' : '') : 'Sample doctors and times. Nothing is sent to NexHealth or a real office.'}</p>`;
    if (bk.step === 1) {
      h += `<p class="bkl">Type of visit</p><div class="bkr">${BK_TYPES.map((t, i) => `<button class="chip${i === bk.type ? ' on' : ''}" aria-pressed="${i === bk.type}" data-bk="type" data-v="${i}">${t[0]}</button>`).join('')}</div>
        <p class="bkl">Doctor</p><div class="bkr">${bk.providers.map(p => `<button class="chip${p.id === bk.prov ? ' on' : ''}" aria-pressed="${p.id === bk.prov}" data-bk="prov" data-v="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>`;
      h += days.length ? `<p class="bkl">Day</p><div class="bkr bkdays">${days.map(x => `<button class="chip${x === bk.day ? ' on' : ''}" aria-pressed="${x === bk.day}" data-bk="day" data-v="${x}">${new Date(x + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</button>`).join('')}</div>
        <p class="bkl">Open times</p><div class="bkt">${mine.filter(s => localDay(s.time) === bk.day).map(s => `<button class="btn ghost" data-bk="slot" data-v="${bk.slots.indexOf(s)}">${bkTime(s)}</button>`).join('')}</div>` : '<p class="mut">No open times for this doctor. Try another one.</p>';
    } else {
      const s = bk.slot;
      h += `<dl class="bkd"><div><dt>When</dt><dd>${bkDay(s)}, ${bkTime(s)}</dd></div><div><dt>Doctor</dt><dd>${esc(prov.name)}</dd></div><div><dt>Visit</dt><dd>${BK_TYPES[bk.type][0]}</dd></div></dl><p class="bkl">Insurance</p>${bkIns()}`;
      h += bk.step === 2 ? `<p class="mut small">Your name and insurance stay in CollectCare and are not sent. A sample practice can\u2019t be checked against your plan\u2019s network.</p><div class="drow"><button class="btn ghost" data-bk="back">Back</button><button class="btn" data-bk="book">Book test visit</button></div>`
        : `<p class="small">Saved under Upcoming appointments with a Test label.${bk.nexId ? ' NexHealth demo booking number ' + esc(bk.nexId) + '.' : ''}</p><div class="drow"><button class="btn" data-bk="close">Done</button></div>`;
    }
    d.innerHTML = h; d.scrollTop = 0;
  }
  async function onBookClick(e) {
    const d = $('#bookDlg'), t = e.target.closest('[data-bk]'); if (!t) { if (e.target === d) d.close(); return; }
    const a = t.dataset.bk, v = t.dataset.v; if (a === 'close') return d.close();
    if (!bk || bk.busy) return;
    if (a === 'type') bk.type = +v;
    if (a === 'prov') bk.prov = bk.providers.find(p => String(p.id) === v).id;
    if (a === 'day') bk.day = v;
    if (a === 'slot') { bk.slot = bk.slots[+v]; bk.step = 2; }
    if (a === 'back') bk.step = 1;
    if (a === 'book') {
      bk.busy = true; busy(t, true); t.textContent = 'Booking\u2026';
      try {
        const s = bk.slot, r = NEX ? await callBook({ action: 'book', slot: s }) : {}, x = new Date(s.time);
        const data = { date: localDay(s.time), time: String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'), with: bk.providers.find(p => p.id === bk.prov).name, where: bk.practice, reason: 'TEST: ' + BK_TYPES[bk.type][0], notes: 'Test booking. Not a real appointment.', test: true };
        if (r.id) data.nex_id = bk.nexId = String(r.id);
        const q = await sb.from('items').insert({ member_id: bk.m.id, kind: 'visit', data }); if (q.error) throw q.error;
        log('Booked test visit', first(bk.m.full_name)); bk.step = 3; await loadAll();
      } catch (er) { bk.busy = false; drawBook(); throw er; }
      bk.busy = false;
    }
    drawBook();
    if (a === 'slot' || a === 'back' || a === 'book') $('#bookDlg h2').focus(); else { const f = $(`#bookDlg [data-bk="${a}"][data-v="${v}"]`); if (f) f.focus(); }
  }
  async function cancelTest(it, m) {
    if (!await confirmBox('Cancel this test visit?', 'It will be removed from ' + first(m.full_name) + '\u2019s appointments.', 'Cancel test visit')) return;
    if (it.data.nex_id && NEX) await callBook({ action: 'cancel', id: it.data.nex_id });
    const { error } = await sb.from('items').delete().eq('id', it.id); if (error) return fail(error);
    log('Canceled test visit', first(m.full_name)); await loadAll(); toast('Test visit canceled');
  }

  // Use it before you lose it: built from the plan year and what this family entered.
  function useCard(m, p, py) {
    const mi = items.filter(x => x.member_id === m.id), f = first(m.full_name), d = p ? p.data : {};
    const start = d.year_start || (new Date().getFullYear() + '-01-01');
    const vis = mi.filter(x => x.kind === 'visit' && x.data.date && x.data.date >= start && x.data.date <= localDay());
    const has = rx => vis.some(x => rx.test([x.data.reason, x.data.with, x.data.notes].join(' ')));
    const flu = mi.some(x => x.kind === 'vaccine' && /flu|influenza/i.test(x.data.name || '') && (x.data.date || '') >= (new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1) + '-08-01');
    const ins = mi.filter(x => x.kind === 'insurance'), dental = ins.some(x => /dental/i.test([x.data.type, x.data.plan].join(' '))), vision = ins.some(x => /vision/i.test([x.data.type, x.data.plan].join(' ')));
    const T = [];
    if (p) T.push(has(/physical|annual|wellness|preventive|check.?up/i) ? ['ok', 'Annual physical', 'Logged this plan year.', ''] : ['go', 'Annual physical', 'Preventive visits are usually $0 in network. None logged this plan year.', 'c_pcp']);
    if (!flu) T.push(['go', 'Flu shot', 'Usually $0 at in-network pharmacies. None logged this season.', 'c_rx']);
    if (dental) T.push(has(/dental|dentist|cleaning/i) ? ['ok', 'Dental cleaning', 'Logged this plan year.', ''] : ['go', 'Dental cleaning', 'Many dental plans cover two cleanings a year at no cost. Check your plan.', '']);
    if (vision) T.push(has(/eye|vision|optom/i) ? ['ok', 'Eye exam', 'Logged this plan year.', ''] : ['go', 'Eye exam', 'Most vision plans include one exam a year. Check your plan.', '']);
    const ded = num(d.ded), dm = num(d.ded_met) || 0, oop = num(d.oop), om = num(d.oop_met) || 0;
    if (ded && dm >= ded) T.push(['go', 'Deductible met', 'Covered care costs less until it resets in ' + py.left + ' days. A good time for care you\u2019ve been putting off.', 'c_spec']);
    else if (ded && dm > 0) T.push(['info', 'Deductible progress', usd(dm) + ' of ' + usd(ded) + ' met. It resets to $0 in ' + py.left + ' days.', '']);
    if (oop && om >= oop) T.push(['go', 'Out-of-pocket max met', 'Covered in-network care should be $0 until the plan year resets in ' + py.left + ' days.', 'c_spec']);
    if (num(d.hsa)) T.push(['info', 'HSA or FSA balance ' + usd(d.hsa), 'FSA money usually must be spent by the plan year deadline. HSA money rolls over.', '']);
    if (!T.length) return '';
    return `<div class="card usec" id="s-use"><div class="fh2"><h2>Use it before you lose it</h2><span class="mut small">${py.left} days left in ${esc(f)}\u2019s plan year</span></div><div class="ug">` +
      T.map(([k, t, s, chip]) => `<div class="ui ${k}"><b>${esc(t)}</b><span class="mut small">${esc(s)}</span>${chip && p ? `<button class="lnk small" data-act="findCare" data-id="${p.id}" data-chip="${chip}">Find nearby \u203a</button>` : ''}${k === 'ok' ? '<span class="tag ok">Done</span>' : ''}</div>`).join('') + '</div></div>';
  }
  window.CCB = {
    state: () => ({ user, home: home(), members, items, docs, cur, ben: BEN }),
    helpers: { primaryIns, planYear, ageOf, upcoming, apptWhen, homeCity, homeFull, usd, num, first, jerryData, localDay },
    near: () => NEAR.list,
    run: (act, ds) => { const b = document.createElement('button'); b.dataset.act = act; Object.assign(b.dataset, ds || {}); b.hidden = true; $('#memBody').appendChild(b); onFamilyClick({ target: b, preventDefault() { } }); b.remove(); },
    select: id => { cur = id; renderFamily(); }
  };
  function renderSide() {
    const f = famName(); $('#dsub').textContent = (f ? f + ' family' : 'Your family') + ' \u00b7 private beta';
    $('#dAdmin').hidden = !isAdmin;
  }
  function renderFamily() {
    renderSide();
    $('#memEmpty').hidden = members.length > 0;
    const m = members.find(x => x.id === cur);
    const f = famName();
    if (!m) { $('#ctx').textContent = (f ? f + ' family' : 'Your family') + ' \u00b7 private beta'; $('#hello').textContent = 'Your family'; $('#qaRow').innerHTML = ''; $('#memBody').innerHTML = ''; renderHomeLn(); return; }
    const mi = items.filter(x => x.member_id === m.id), md = docs.filter(x => x.member_id === m.id);
    const age = ageOf(m), p = primaryIns(mi), d = p ? p.data : {}, py = planYear(d);
    const rel = m.relationship === 'self' ? 'you' : (REL[m.relationship] || '').toLowerCase();
    $('#ctx').textContent = [(f ? f + ' family' : 'Your family') + ' \u00b7 viewing ' + first(m.full_name) + ' (' + [rel, age != null ? age : ''].filter(Boolean).join(', ') + ')', p ? (d.payer_name && d.plan && d.plan.indexOf(d.payer_name) < 0 ? d.payer_name + ' ' : '') + (d.plan || 'Insurance') : 'No insurance on file yet', home() ? homeCity(home()) : ''].filter(Boolean).join(' \u00b7 ');
    $('#hello').textContent = (m.relationship === 'self' ? 'Your ' : first(m.full_name) + '\u2019s ') + py.year + ' benefits';
    const camBtn = NAT ? '<button class="qb" data-act="scan">' + ICO.cam + 'Scan a card</button>' : (TOUCH ? '<label class="qb">' + ICO.cam + 'Take a photo<input type="file" id="camTop" accept="image/*" capture="environment" hidden></label>' : '<button class="qb" data-act="qUpload">' + ICO.up + 'Upload a card</button>');
    $('#qaRow').innerHTML = (p && BEN ? `<button class="qb" data-act="checkBen" data-id="${p.id}">${ICO.chk}Check with my insurer</button>` : '') +
      `<button class="qb" data-act="qr">${ICO.qr}Check-in QR</button><button class="qb urg" data-act="qUrgent">${ICO.plus}Nearest urgent care</button>` + `<a class="qbot" href="jerry.html?m=${encodeURIComponent(m.id)}" aria-label="Check in with Jerry, the health bot" title="Check in with Jerry"><img src="bot.svg" alt="" width="54" height="54"></a>` + camBtn +
      `<button class="qb" data-act="addMember">${ICO.add}Add family member</button>`;

    // Insurance card + family tiles
    let h = '<div class="toprow" id="ov">' + insCard(m, p, mi);
    const fd = d.ded_fam ? 'Family deductible ' + (d.ded_fam_met != null ? usd(d.ded_fam_met) + ' of ' : '') + usd(d.ded_fam) : (d.oop_fam ? 'Family out-of-pocket ' + (d.oop_fam_met != null ? usd(d.oop_fam_met) + ' of ' : '') + usd(d.oop_fam) : '');
    h += `<div class="card famcard"><div class="fh2"><h2>${esc(f ? f + ' family' : 'Your family')} \u00b7 ${members.length} member${members.length === 1 ? '' : 's'}</h2>${fd ? `<span class="mut small">${esc(fd)}</span>` : ''}</div><div class="fam">` +
      members.map((x, i) => { const a = ageOf(x); return `<button data-mid="${x.id}" class="${x.id === cur ? 'on' : ''}"><span class="av av${i % 5}">${esc(initials(x.full_name))}</span><b>${esc(first(x.full_name))}</b><span class="small mut">${esc(REL[x.relationship] || '')}${a != null ? ' \u00b7 ' + a : ''}</span></button>`; }).join('') +
      `<button class="addt" data-act="addMember"><span class="av">+</span><b>Add someone</b><span class="small mut">Spouse, child, parent</span></button></div></div>`;

    // About this person
    const nIns = mi.filter(x => x.kind === 'insurance').length, nDoc = mi.filter(x => x.kind === 'doctor').length, nMed = mi.filter(x => x.kind === 'medication').length;
    h += `<div class="card about"><div class="fh2"><h2>About ${esc(first(m.full_name))}</h2><span class="a"><button class="btn ghost sm" data-act="editMember">Edit</button> <button class="btn red sm" data-act="delMember">Remove</button></span></div>
      <div class="who"><span class="av big av${Math.max(0, members.indexOf(m)) % 5}">${esc(initials(m.full_name))}</span><div><b>${esc(m.full_name)}</b><div class="mut small">${esc(REL[m.relationship] || '')}${age != null ? ' \u00b7 ' + age + ' years old' : ''}${m.birth_date ? ' \u00b7 Born ' + esc(new Date(m.birth_date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })) : ''}</div></div></div>
      ${m.notes ? `<p class="d small">${esc(m.notes)}</p>` : ''}
      <div class="stats"><div><b>${nIns}</b><span>Insurance plan${nIns === 1 ? '' : 's'}</span></div><div><b>${nDoc}</b><span>Doctor${nDoc === 1 ? '' : 's'}</span></div><div><b>${nMed}</b><span>Medication${nMed === 1 ? '' : 's'}</span></div><div><b>${md.length}</b><span>Document${md.length === 1 ? '' : 's'}</span></div></div>
      ${p && BEN ? `<p class="small mut ins">${d.payer_id ? 'Insurer for benefit checks: <b>' + esc(d.payer_name || d.payer_id) + '</b> \u00b7 ' : ''}<button class="lnk small" data-act="pickPayer" data-id="${p.id}">${d.payer_id ? 'Change' : 'Find my insurance company'}</button></p>` : ''}</div>`;
    h += glanceCard(m, mi, p, py) + '</div>';
    h += '<div class="row2">' + jerryCard(m) + nearCard() + '</div>';
    h += '<div class="row2 r3">' + apptCard(m) + useCard(m, p, py) + '</div>';
    h += findCard(m, p);

    h += '<div class="sects">';
    ORDER.forEach(k => {
      const K = KINDS[k]; let list = mi.filter(x => x.kind === k); if (K.sort) list = list.slice().sort(K.sort);
      h += `<div class="card sect" id="s-${k}"><div class="sh"><h3>${esc(K.label)}</h3><button class="btn ghost sm" data-act="addItem" data-kind="${k}">Add</button></div>` +
        (list.length ? list.map(x => `<div class="it"><div><div class="t">${esc(K.t(x.data) || K.one)}</div><div class="d">${K.s(x.data).filter(Boolean).map(esc).join('\n')}</div></div><div class="a">${NAT && k === 'medication' ? remBtn(x) : ''}<button class="lnk small" data-act="editItem" data-id="${x.id}">Edit</button><button class="lnk small" data-act="delItem" data-id="${x.id}">Delete</button></div></div>`).join('') : `<p class="empty">No ${esc(K.label.toLowerCase())} yet.</p>`) + '</div>';
    });
    h += `<div class="card sect" id="s-docs"><div class="sh"><h3>Documents</h3><span>${NAT ? '<button class="btn sm" data-act="scan">Scan with camera</button> ' : (TOUCH ? '<label class="btn sm">Take a photo<input type="file" id="camFile" accept="image/*" capture="environment" hidden></label> ' : '')}<label class="btn ghost sm">Upload<input type="file" id="upFile" accept="application/pdf,image/jpeg,image/png,image/heic,image/heif,image/webp" hidden></label></span></div><p class="mut small">Insurance cards, lab reports, visit summaries. PDF or photo, up to 10 MB.</p>` +
      (md.length ? md.map(x => `<div class="it"><div><div class="t">${esc(x.name)}</div><div class="d">${fmt(x.created_at)} · ${Math.max(1, Math.round((x.size_bytes || 0) / 1024))} KB</div></div><div class="a"><button class="lnk small" data-act="openDoc" data-id="${x.id}">Open</button><button class="lnk small" data-act="delDoc" data-id="${x.id}">Delete</button></div></div>`).join('') : '<p class="empty">No documents yet.</p>') + '</div></div>';
    $('#memBody').innerHTML = h;
    $('#memBody').querySelectorAll('[data-w]').forEach(e => { e.style.width = e.dataset.w + '%'; });
    ['#upFile', '#camFile'].forEach(s => { const el = $(s); if (el) el.addEventListener('change', () => upload(el)); });
    const ct = $('#camTop'); if (ct) ct.addEventListener('change', () => upload(ct));
    renderHomeLn(); loadNear();
  }
  const ICO = {
    qr: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    add: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  // A card-style view of what the person typed in from their own insurance card.
  function insCard(m, p, mi) {
    if (!p) return `<div class="ic icempty"><div class="cb-top"><div class="cb-logo">${CARDLOGO}<span>Insurance card</span></div></div><div class="ice"><b>Add ${esc(m.relationship === 'self' ? 'your' : first(m.full_name) + '\u2019s')} insurance card</b><p class="mut small">Type in the details from the card. You can also upload a photo of the front and back to Documents.</p><button class="btn sm" data-act="addItem" data-kind="insurance">Add insurance</button></div></div>`;
    const d = p.data, others = mi.filter(x => x.kind === 'insurance' && x.id !== p.id);
    const holder = d.holder_name ? 'Subscriber: ' + esc(String(d.holder_name).toUpperCase()) + (d.holder_dob ? '<br>Subscriber DOB: ' + esc(d.holder_dob) : '') : (m.relationship === 'self' ? 'Subscriber' : 'Member');
    const dob = m.birth_date ? '<br>DOB: ' + esc(m.birth_date) : '';
    const status = d.coverage === 'inactive' ? '<span class="cb-st bad">Insurer reports inactive</span>' : (d.coverage === 'active' && d.src === 'insurer' ? '<span class="cb-st ok">Active \u00b7 checked ' + esc(checkedOn(d)) + '</span>' : '<span class="cb-hsa">Entered by you</span>');
    return `<div class="icw"><div class="ic"><div class="cb-top"><div class="cb-logo">${CARDLOGO}<span>Insurance card</span></div><div class="cb-net">${esc(d.payer_name || d.type || 'Health plan')}<small>${esc(d.type || 'Medical')}</small></div></div>
<div class="cb-body"><div class="cb-l"><div class="cb-name">${esc(String(m.full_name).toUpperCase())}</div><div class="cb-k">Member ID:</div><div class="cb-id">${esc(d.member_id || '\u2014')}</div><hr><dl>${d.group ? `<dt>Group No:</dt><dd>${esc(d.group)}</dd>` : ''}${d.c_pcp ? `<dt>Office visit:</dt><dd>${esc(d.c_pcp)}</dd>` : ''}${d.c_spec ? `<dt>Specialist:</dt><dd>${esc(d.c_spec)}</dd>` : ''}${d.c_er ? `<dt>ER:</dt><dd>${esc(d.c_er)}</dd>` : ''}${d.c_rx ? `<dt>Rx generic:</dt><dd>${esc(d.c_rx)}</dd>` : ''}</dl></div>
<div class="cb-r"><div class="cb-plan">${esc(d.plan || 'Insurance')}</div><div class="cb-sub">${holder}${dob}</div><hr><div class="cb-info">${d.phone ? `<span>Member services</span><br>${esc(d.phone)}` : '<span>Add the member services phone</span> from the back of the card.'}</div></div></div>
<div class="cb-bot">${status}<span class="cb-badges">${d.hsa ? '<span class="cb-ppo">HSA</span>' : ''}${d.c_rx ? '<span class="cb-rx">R<sub>x</sub></span>' : ''}</span></div></div>
<div class="icact"><button class="lnk small" data-act="editItem" data-id="${p.id}">Edit card details</button>${others.length ? `<span class="mut small">Also on file: ${others.map(x => esc(x.data.plan || x.data.type || 'plan')).join(', ')}</span>` : ''}</div></div>`;
  }
  const CARDLOGO = '<svg viewBox="0 0 24 28" aria-hidden="true"><rect x="1" y="3" width="22" height="22" rx="6" fill="#1d4f91"/><path d="M10 7h4v5h5v4h-5v5h-4v-5H5v-4h5z" fill="#fff"/></svg>';

  // Benefits at a glance, built only from numbers the user entered from their own plan.
  function bar(label, met, max) {
    const pct = Math.max(0, Math.min(100, Math.round(met / max * 100))), left = Math.max(0, max - met);
    return `<div class="bf"><div class="bfh"><b>${esc(label)}</b><span>${usd(met)} of ${usd(max)}</span></div><div class="bt" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i data-w="${pct}"></i></div><div class="small mut">${left ? usd(left) + ' left' : 'Met'}</div></div>`;
  }
  const BEN = !!(window.CC_CONFIG && window.CC_CONFIG.benefits);
  async function callBen(body) {
    const { data, error } = await sb.functions.invoke('benefits', { body });
    if (error) { let j = {}; try { j = await error.context.json(); } catch (e) { } return { ...j, error: j.error || 'Benefit checks are not available right now.' }; }
    return data || {};
  }
  async function pickPayer(it) {
    const q = await ask('Find your insurance company', [['q', 'Name on your card, like Blue Shield of California or Aetna', 'text', 1]], { q: it.data.payer_name || it.data.plan || '' }, 'Search');
    if (!q) return;
    toast('Searching\u2026');
    const r = await callBen({ action: 'payers', q: q.q });
    if (r.error) return toast(r.error);
    const list = (r.payers || []).filter(x => x.elig !== 'NOT_SUPPORTED');
    if (!list.length) return toast('No insurers that support benefit checks matched. Try another name.');
    const c = await ask('Which one is on your card?', [['pid', 'Insurance company', 'select', 1, list.map(x => [x.id, x.name + ' (' + x.id + ')' + (x.elig === 'ENROLLMENT_REQUIRED' ? ' \u00b7 needs setup' : '')])]], {}, 'Use this one');
    if (!c) return;
    const pick = list.find(x => x.id === c.pid);
    const { error } = await sb.from('items').update({ data: { ...it.data, payer_id: pick.id, payer_name: pick.name } }).eq('id', it.id);
    if (error) return fail(error); log('Set insurance company', pick.name); await loadAll(); toast('Insurer saved');
  }
  // Dates for benefit checks use the person's own time zone, not the server's (UTC).
  function localDay(t) { const x = t ? new Date(t) : new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function checkedOn(d) {
    const t = d.checked_at ? new Date(d.checked_at) : null;
    if (t && !isNaN(t)) return t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    return d.as_of || '';
  }
  async function checkBen(it, m) {
    toast('Checking with your insurer\u2026');
    const r = await callBen({ action: 'check', item_id: it.id, today: localDay() });
    if (r.need === 'payer') return pickPayer(it);
    if (r.error) return ask(r.test ? 'Test check' : 'Benefit check', [], {}, 'OK', esc(r.error));
    const b = r.benefits || {};
    const L = [['ded', 'Deductible'], ['ded_met', 'Deductible met'], ['oop', 'Out-of-pocket max'], ['oop_met', 'Out-of-pocket spent'], ['c_pcp', 'Primary care'], ['c_spec', 'Specialist'], ['c_urgent', 'Urgent care'], ['c_er', 'Emergency room'], ['c_rx', 'Generic drugs'], ['coins', 'Coinsurance']];
    const rows = L.filter(([k]) => b[k]).map(([k, l]) => esc(l) + ': <b>' + esc(/^c_|coins/.test(k) ? b[k] : usd(b[k])) + '</b>').join('<br>');
    if (r.test) return ask('Test check worked', [], {}, 'OK', 'Benefit checks are in <b>test mode</b>, so this is Stedi\u2019s sample Aetna member, not ' + esc(first(m.full_name)) + '\u2019s plan. Nothing was saved.<br><br>' + (rows || 'No amounts in the sample.'));
    await loadAll();
    toast(b.coverage === 'inactive' ? 'Your insurer reports this coverage as inactive' : 'Benefits updated from your insurer');
  }
  // Benefits at a glance, built only from numbers the user entered or their insurer returned.
  function gbar(met, max, cls) { const pct = max ? Math.max(0, Math.min(100, Math.round(met / max * 100))) : 100; return `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i class="${cls}" data-w="${pct}"></i></div>`; }
  function glanceCard(m, mi, p, py) {
    let h = `<div class="card glance" id="s-ben"><div class="fh2"><h2>Year at a glance</h2>${p ? `<button class="btn ghost sm" data-act="editItem" data-id="${p.id}">Update amounts</button>` : ''}</div>`;
    if (!p) return h + `<p class="mut small">Add ${esc(m.relationship === 'self' ? 'your' : first(m.full_name) + '\u2019s')} insurance to see the deductible, out-of-pocket maximum and what visits cost.</p></div>`;
    const d = p.data, ded = num(d.ded), dm = num(d.ded_met) || 0, oop = num(d.oop), om = num(d.oop_met) || 0;
    const start = d.year_start || (new Date().getFullYear() + '-01-01');
    const vis = mi.filter(x => x.kind === 'visit' && x.data.date && x.data.date >= start && x.data.date <= localDay());
    const paid = vis.reduce((a, x) => a + (num(x.data.paid) || 0), 0), billed = vis.reduce((a, x) => a + (num(x.data.billed) || 0), 0);
    if (ded == null && oop == null) h += `<p class="mut small">Add your deductible and out-of-pocket maximum from your plan\u2019s website or app${BEN ? ', or select <b>Check with my insurer</b>' : ''} to see what you\u2019ve met.</p>`;
    else {
      h += '<div class="g2">';
      if (ded != null) h += `<div><div class="mut small">Deductible met</div><div class="big">${usd(dm)} <span class="of">/ ${usd(ded)}</span></div>${gbar(dm, ded, 'b1')}<div class="mut xs">${ded - dm > 0 ? usd(ded - dm) + ' to go' : 'Deductible met'}</div></div>`;
      if (oop != null) h += `<div><div class="mut small">Out-of-pocket max</div><div class="big">${usd(om)} <span class="of">/ ${usd(oop)}</span></div>${gbar(om, oop, 'b2')}<div class="mut xs">${oop - om > 0 ? usd(oop - om) + ' until care is covered 100%' : 'Max met \u00b7 covered in-network care should be $0'}</div></div>`;
      h += '</div>';
    }
    const C = [['c_pcp', 'primary care'], ['c_spec', 'specialist'], ['c_urgent', 'urgent care'], ['c_er', 'ER'], ['coins', 'after deductible']].filter(([k]) => d[k]).map(([k, l]) => d[k] + ' ' + l);
    const bits = [py.left + ' days left in the plan year (resets ' + py.end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) + ').'];
    if (C.length) bits.push('Costs: ' + C.join(' \u00b7 ') + '.');
    if (d.hsa) bits.push('HSA/FSA balance ' + usd(d.hsa) + '.');
    if (vis.length) bits.push(vis.length + ' visit' + (vis.length > 1 ? 's' : '') + ' this plan year' + (billed ? ', billed ' + usd(billed) : '') + (paid ? ', you paid ' + usd(paid) : '') + '.');
    h += `<p class="mut small gl">${esc(bits.join(' '))}</p>`;
    const foot = d.src === 'insurer'
      ? `From ${esc(d.payer_name || 'your insurer')}\u2019s real-time benefits check on ${esc(checkedOn(d))}. Totals can lag behind claims that are still processing.`
      : `Entered by you from your plan${d.as_of ? ', as of ' + esc(d.as_of) : ''}.${BEN ? '' : ' CollectCare doesn\u2019t pull these from your insurer yet.'} Check with your plan before a visit.`;
    return h + `<p class="mut xs">${foot}</p></div>`;
  }
  function findCard(m, p) {
    if (!p) return '';
    const d = p.data, FIND = Object.keys(CHIP_CARE);
    const C = [['c_tele', 'Video visit'], ['coins', 'After deductible']].filter(([k]) => d[k]);
    return `<div class="card findc" id="s-find"><div class="fh2"><h2>Find in-network care</h2><span class="mut small">Tap a type of care \u00b7 ${esc(d.payer_name || d.plan || 'your plan')}</span></div><div class="chips">` +
      FIND.map(k => `<button type="button" class="chipc fbtn" data-act="findCare" data-id="${p.id}" data-chip="${k}" aria-label="Find in-network ${esc(CHIP_CARE[k][0].toLowerCase())}"><span>${esc(CHIP_CARE[k][0])}</span><b>${d[k] ? esc(d[k]) : 'Find'}</b><i>${d[k] ? 'Find providers \u203a' : 'Search nearby \u203a'}</i></button>`).join('') +
      C.map(([k, l]) => `<div class="chipc"><span>${esc(l)}</span><b>${esc(d[k])}</b></div>`).join('') + '</div></div>';
  }

  // ---------- Find in-network care ----------
  // Providers come from the national NPI registry (NLM Clinical Tables API). CollectCare can't see a plan's
  // network yet, so every result is "not confirmed" until the member checks their plan's directory or calls,
  // and what the plan said is saved with the date.
  const NPI_API = 'https://clinicaltables.nlm.nih.gov/api/';
  const GEO = NAT ? 'https://collectmycare.com/geo/' : '../geo/';
  const qq = s => '"' + s + '"';
  const PT = (...a) => a.map(s => 'provider_type:' + qq(s)).join(' OR ');
  const SP = (...a) => a.map(s => 'licenses.taxonomy.specialization:' + qq(s)).join(' OR ');
  const CL = (...a) => a.map(s => 'licenses.taxonomy.classification:' + qq(s)).join(' OR ');
  const OR = (...a) => a.join(' OR ');
  // [key, label, query, 'org' for places]
  const CARE = {
    primary: ['primary', 'Primary care (family and internal medicine)', PT('Physician/Family Practice', 'Physician/Internal Medicine', 'Physician/General Practice')],
    family: ['family', 'Family medicine', PT('Physician/Family Practice')],
    internal: ['internal', 'Internal medicine', PT('Physician/Internal Medicine')],
    peds: ['peds', 'Pediatrics', PT('Physician/Pediatric Medicine')],
    obgyn: ['obgyn', 'OB-GYN', PT('Physician/Obstetrics & Gynecology')],
    np: ['np', 'Nurse practitioner', PT('Nurse Practitioner')],
    allergy: ['allergy', 'Allergy and immunology', OR(PT('Physician/Allergy/ Immunology'), SP('Allergy & Immunology'))],
    cardio: ['cardio', 'Cardiology (heart)', OR(PT('Physician/Cardiovascular Disease (Cardiology)'), SP('Cardiovascular Disease'))],
    derm: ['derm', 'Dermatology (skin)', PT('Physician/Dermatology')],
    endo: ['endo', 'Endocrinology and diabetes', SP('Endocrinology, Diabetes & Metabolism')],
    ent: ['ent', 'Ear, nose and throat (ENT)', PT('Physician/Otolaryngology')],
    gi: ['gi', 'Gastroenterology (digestive)', OR(PT('Physician/Gastroenterology'), SP('Gastroenterology'))],
    onc: ['onc', 'Hematology and oncology (cancer)', OR(SP('Hematology & Oncology', 'Medical Oncology', 'Hematology'), PT('Physician/Hematology-Oncology', 'Physician/Medical Oncology'))],
    neph: ['neph', 'Nephrology (kidney)', OR(SP('Nephrology'), PT('Physician/Nephrology'))],
    neuro: ['neuro', 'Neurology', PT('Physician/Neurology')],
    ophth: ['ophth', 'Ophthalmology (eye doctor, MD)', PT('Physician/Ophthalmology')],
    opt: ['opt', 'Optometry (eye exams and glasses)', PT('Optometry')],
    ortho: ['ortho', 'Orthopedics (bones and joints)', OR(CL('Orthopaedic Surgery'), PT('Physician/Orthopedic Surgery'))],
    pod: ['pod', 'Podiatry (foot and ankle)', PT('Podiatry')],
    psych: ['psych', 'Psychiatry', PT('Physician/Psychiatry')],
    pulm: ['pulm', 'Pulmonology (lungs)', OR(SP('Pulmonary Disease'), PT('Physician/Pulmonary Disease'))],
    rheum: ['rheum', 'Rheumatology', OR(SP('Rheumatology'), PT('Physician/Rheumatology'))],
    sleep: ['sleep', 'Sleep medicine', OR(SP('Sleep Medicine'), PT('Physician/Sleep Medicine'))],
    uro: ['uro', 'Urology', PT('Physician/Urology')],
    pt: ['pt', 'Physical therapy', CL('Physical Therapist')],
    chiro: ['chiro', 'Chiropractic', PT('Chiropractic')],
    therapy: ['therapy', 'Therapists and counselors', CL('Psychologist', 'Clinical Social Worker', 'Marriage & Family Therapist', 'Counselor')],
    mh: ['mh', 'Mental health clinics', OR(CL('Community/Behavioral Health'), SP('Mental Health (Including Community Mental Health Center)')), 'org'],
    urgent: ['urgent', 'Urgent care centers', SP('Urgent Care'), 'org'],
    clinic: ['clinic', 'Primary care and community clinics', SP('Primary Care', 'Federally Qualified Health Center (FQHC)', 'Rural Health'), 'org'],
    hosp: ['hosp', 'Hospitals', CL('General Acute Care Hospital'), 'org'],
    rx: ['rx', 'Pharmacies', SP('Community/Retail Pharmacy'), 'org'],
    img: ['img', 'Imaging and radiology', OR(CL('Radiology'), SP('Diagnostic Radiology', 'Mammography', 'Magnetic Resonance Imaging (MRI)')), 'org'],
    lab: ['lab', 'Labs', CL('Clinical Medical Laboratory'), 'org']
  };
  // Benefit chip -> what to search. The first option is the default.
  const CHIP_CARE = {
    c_pcp: ['Primary care', ['primary', 'family', 'internal', 'peds', 'obgyn', 'np', 'clinic']],
    c_spec: ['Specialist', ['cardio', 'derm', 'ortho', 'gi', 'endo', 'ent', 'neuro', 'onc', 'pulm', 'rheum', 'uro', 'allergy', 'neph', 'ophth', 'opt', 'pod', 'sleep', 'obgyn', 'psych', 'pt', 'chiro']],
    c_urgent: ['Urgent care', ['urgent']],
    c_er: ['Emergency room', ['hosp']],
    c_ther: ['Therapy', ['therapy', 'psych', 'mh']],
    c_rx: ['Pharmacy', ['rx']]
  };
  // Insurers' own public provider directories, matched on the insurer or plan name.
  const DIRS = [
    [/kaiser/i, 'Kaiser Permanente', 'https://healthy.kaiserpermanente.org/doctors-locations'],
    [/anthem/i, 'Anthem', 'https://www.anthem.com/find-care/'],
    [/^(?!.*blue cross).*blue shield of california|blueshieldca/i, 'Blue Shield of California', 'https://www.blueshieldca.com/fad/home'],
    [/aetna/i, 'Aetna', 'https://www.aetna.com/dsepublic/'],
    [/united ?health|\buhc\b|\bumr\b/i, 'UnitedHealthcare', 'https://www.uhc.com/find-a-doctor'],
    [/cigna/i, 'Cigna', 'https://hcpdirectory.cigna.com/web/public/consumer/directory/search'],
    [/humana/i, 'Humana', 'https://finder.humana.com/finder/search'],
    [/^\s*(original )?medicare\b/i, 'Medicare', 'https://www.medicare.gov/care-compare/'],
    [/blue cross|blue shield|bcbs|highmark|regence|premera|carefirst|wellmark|horizon/i, 'Blue Cross Blue Shield', 'https://provider.bcbs.com/']
  ];
  function planDir(d) { const s = [d.payer_name, d.plan].filter(Boolean).join(' '); const h = DIRS.find(([rx]) => rx.test(s)); return h ? { name: h[1], url: h[2] } : null; }
  function telOf(p) { const t = String(p || '').replace(/\D/g, ''); return t.length >= 10 ? t.slice(-10) : ''; }
  function niceTel(t) { return t ? '(' + t.slice(0, 3) + ') ' + t.slice(3, 6) + '-' + t.slice(6) : ''; }
  function tc(s) { return String(s || '').toLowerCase().replace(/(^|[\s\-\/'(&.])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Llc|Inc|Pc|Lp|Llp|Md|Do|Np|Pa|Pt|Dpt|Od|Usa|Ii|Iii|Iv|Mri|Ct|Fqhc|Ucla|Usc)\b/g, m => m.toUpperCase()).replace(/\bMc([a-z])/g, (m, a) => 'Mc' + a.toUpperCase()); }
  async function getJ(u, signal) { const r = await fetch(u, { signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  const geo = { idx: null, z: {} };
  async function zf(p) { if (!geo.z[p]) { try { geo.z[p] = await getJ(GEO + 'z' + p + '.json'); } catch (e) { geo.z[p] = {}; } } return geo.z[p]; }
  function hav(a, b, c, d) { const R = 3958.8, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  async function zipsNear(lat, lng, mi) {
    if (!geo.idx) geo.idx = await getJ(GEO + 'idx.json');
    const ps = Object.keys(geo.idx).filter(p => { const b = geo.idx[p]; return hav(lat, lng, Math.max(b[2], Math.min(b[3], lat)), Math.max(b[4], Math.min(b[5], lng))) <= mi; });
    const fs = await Promise.all(ps.map(zf)), out = [];
    fs.forEach(f => { for (const z in f) { const d = hav(lat, lng, f[z][0], f[z][1]); if (d <= mi) out.push({ z, d }); } });
    return out.sort((a, b) => a.d - b.d);
  }
  function zipQ(zs) {
    let l = zs.map(x => x.z);
    if (l.length > 90) { l = [...new Set(l.map(z => z.slice(0, 4)))]; if (l.length > 90) l = [...new Set(l.map(z => z.slice(0, 3)))]; }
    return 'addr_practice.zip:(' + l.map(z => z + '*').join(' OR ') + ')';
  }
  const NDF = ['NPI', 'name.full', 'name.credential', 'provider_type', 'licenses.taxonomy.specialization', 'licenses.taxonomy.classification', 'addr_practice.line1', 'addr_practice.line2', 'addr_practice.city', 'addr_practice.state', 'addr_practice.zip', 'addr_practice.phone'];
  async function searchCare(key, zip, R, signal) {
    const spec = CARE[key], set = spec[3] === 'org' ? 'npi_org' : 'npi_idv';
    const f = await zf(zip.slice(0, 3)); const o = f[zip];
    if (!o) throw new Error('We couldn\u2019t find ZIP code ' + zip + '. Check the number and try again.');
    const zs = await zipsNear(o[0], o[1], R);
    const rings = [R, ...[25, 10, 5, 2, 1].filter(r => r < R)];
    let d, used = R;
    for (let i = 0; i < rings.length; i++) {
      used = rings[i]; const sub = zs.filter(x => x.d <= used); const zz = sub.length ? sub : zs.slice(0, 1);
      d = await getJ(NPI_API + set + '/v3/search?count=500&terms=&df=' + encodeURIComponent(NDF.join(',')) + '&q=' + encodeURIComponent(zipQ(zz) + ' AND (' + spec[2] + ')'), signal);
      if (d[0] <= 500) break;
    }
    const dist = {}; zs.forEach(x => { dist[x.z] = x.d; });
    const seen = {}, out = [];
    (d[3] || []).forEach(row => {
      const r = {}; NDF.forEach((k, j) => { r[k] = row[j]; });
      const z5 = String(r['addr_practice.zip'] || '').slice(0, 5); r.d = dist[z5];
      if (r.d == null || r.d > used + 0.5) return;
      if (set === 'npi_org') { const k = (r['name.full'] + '|' + r['addr_practice.line1']).toUpperCase(); if (seen[k]) return; seen[k] = 1; }
      out.push(r);
    });
    out.sort((a, b) => a.d - b.d);
    return { list: out, total: d[0], used, place: tc(o[2]) + ', ' + o[3] };
  }
  function provOf(r, org) {
    const nm = String(r['name.full'] || ''), parts = nm.split(',');
    const name = org ? tc(nm) : tc(parts.length > 1 ? parts.slice(1).join(' ').trim() + ' ' + parts[0] : nm) + (r['name.credential'] ? ', ' + String(r['name.credential']).replace(/\./g, '').toUpperCase() : '');
    const lst = k => [...new Set(String(r[k] || '').split(/[;|]/).map(x => x.trim()).filter(Boolean))];
    let sp = lst('licenses.taxonomy.specialization'); if (!sp.length) sp = lst('licenses.taxonomy.classification');
    const spec = (sp.length ? sp.slice(0, 3).join(' \u00b7 ') : String(r.provider_type || '').replace(/^Physician\//, ''));
    const zip = String(r['addr_practice.zip'] || '');
    const addr = [tc(r['addr_practice.line1']), tc(r['addr_practice.line2'])].filter(Boolean).join(' ') + ', ' + tc(r['addr_practice.city']) + ', ' + (r['addr_practice.state'] || '') + ' ' + zip.slice(0, 5);
    return { name, spec: tc(spec), addr, tel: telOf(r['addr_practice.phone']), npi: r.NPI, d: r.d };
  }

  const FC = { m: null, ins: null, chip: null, key: null, res: [], shown: 0, ctl: null };
  function findDlg() { return $('#findDlg'); }
  function openFind(m, insItem, chip) {
    const [label, keys] = CHIP_CARE[chip]; const d = insItem.data, dir = planDir(d), mt = telOf(d.phone);
    FC.m = m; FC.ins = insItem; FC.chip = chip; FC.key = keys[0]; FC.res = [];
    const hm = home(), zip = (hm && hm.zip) || localStorage.getItem('cc_zip') || '';
    const cost = d[chip] ? `Your ${esc(label.toLowerCase())} cost: <b>${esc(d[chip])}</b> in network.` : '';
    const er = chip === 'c_er' ? '<div class="note bad"><b>In an emergency, call 911 or go to the nearest ER.</b> Under the federal No Surprises Act, emergency care is billed at your in-network cost sharing even at an out-of-network hospital.</div>' : '';
    findDlg().innerHTML = `<div class="fdh"><div><h2>Find in-network ${esc(label.toLowerCase())}</h2><p class="mut small">For ${esc(first(m.full_name))} \u00b7 ${esc(d.payer_name || d.plan || 'your plan')}${d.member_id ? ' \u00b7 ID ' + esc(d.member_id) : ''}</p></div><button class="lnk" data-fc="close" aria-label="Close">Close</button></div>${er}
      <form class="fform" id="fcForm">${keys.length > 1 ? `<label>${chip === 'c_spec' ? 'Specialty' : 'Type of care'}<select name="key">${keys.map(k => `<option value="${k}">${esc(CARE[k][1])}</option>`).join('')}</select></label>` : ''}
      <label>ZIP code<input name="zip" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required value="${esc(zip)}" placeholder="90277"></label>
      <label>Within<select name="r">${[5, 10, 25, 50].map(r => `<option value="${r}"${r === 10 ? ' selected' : ''}>${r} miles</option>`).join('')}</select></label>
      <button class="btn">Search</button></form>
      <p class="small fwhere">${hm ? `<button type="button" class="lnk small" data-fc="home">From home \u00b7 ${esc(homeCity(hm))}</button> \u00b7 ` : `<button type="button" class="lnk small" data-fc="sethome">Save a home address</button> \u00b7 `}<button type="button" class="lnk small" data-fc="here">Use my current location</button></p>
      ${cost ? `<p class="small">${cost}</p>` : ''}
      <div class="note"><b>Confirm the network with your plan.</b> These are licensed providers near you from the national NPI registry. CollectCare can\u2019t see ${esc(dir ? dir.name : 'your plan')}\u2019s network yet, so check each one in your plan\u2019s directory or call member services before you book. Save what your plan tells you and we\u2019ll show it with the date.
        <div class="fact">${dir ? `<a class="btn sm" href="${dir.url}" target="_blank" rel="noopener" data-fc="dir">Open ${esc(dir.name)}\u2019s directory</a>` : ''}${mt ? `<a class="btn ghost sm" href="tel:+1${mt}">Call member services ${esc(niceTel(mt))}</a>` : ''}${!dir && !mt ? '<span class="small">Use the website or phone number on the back of your card. Add the member services phone to this plan to call from here.</span>' : ''}</div></div>
      <div id="fcList" aria-live="polite"></div>`;
    const f = $('#fcForm');
    f.addEventListener('submit', e => { e.preventDefault(); runFind(); });
    if (f.key) f.key.addEventListener('change', () => { if (/^\d{5}$/.test(f.zip.value)) runFind(); });
    findDlg().showModal();
    if (/^\d{5}$/.test(zip)) runFind(); else f.zip.focus();
    log('Opened find care', label);
  }
  async function runFind() {
    const f = $('#fcForm'), zip = f.zip.value.trim(), R = +f.r.value, key = f.key ? f.key.value : CHIP_CARE[FC.chip][1][0];
    if (!/^\d{5}$/.test(zip)) { f.zip.focus(); return toast('Enter a 5-digit ZIP code'); }
    FC.key = key; localStorage.setItem('cc_zip', zip);
    if (FC.ctl) FC.ctl.abort(); FC.ctl = new AbortController();
    const L = $('#fcList'); L.innerHTML = '<p class="mut">Searching\u2026</p>';
    try {
      const r = await searchCare(key, zip, R, FC.ctl.signal);
      FC.res = r.list.map(x => provOf(x, CARE[key][3] === 'org')); FC.shown = 0; FC.meta = r;
      if (!FC.res.length) { L.innerHTML = `<p class="empty">No ${esc(CARE[key][1].toLowerCase())} found within ${R} miles of ${esc(r.place)}. Try a wider distance.</p>`; return; }
      L.innerHTML = `<p class="small mut">${FC.res.length}${r.total > 500 ? '+' : ''} results for ${esc(CARE[key][1])} within ${r.used} miles of ${esc(r.place)}, closest first.${r.used < R ? ' Narrowed from ' + R + ' miles because there are so many.' : ''}</p><div id="fcRows"></div><button class="btn ghost sm" id="fcMore" hidden>Show more</button>`;
      $('#fcMore').addEventListener('click', moreFind); moreFind();
    } catch (e) {
      if (e.name === 'AbortError') return;
      L.innerHTML = `<p class="msg bad">${esc(/HTTP|fetch|Load failed|NetworkError/i.test(e.message) ? 'The national provider registry didn\u2019t respond. Check your connection and try again.' : e.message)}</p>`;
    }
  }
  function moreFind() {
    const saved = items.filter(x => x.kind === 'doctor' && x.member_id === FC.m.id && x.data.npi).reduce((a, x) => (a[x.data.npi] = x, a), {});
    const dir = planDir(FC.ins.data), next = FC.res.slice(FC.shown, FC.shown + 15);
    $('#fcRows').insertAdjacentHTML('beforeend', next.map((p, i) => {
      const k = FC.shown + i, s = saved[p.npi], st = s ? netTag(s.data) : '<span class="tag">Network not confirmed</span>';
      return `<div class="it fr"><div><div class="t">${esc(p.name)}</div><div class="d">${esc(p.spec)}\n${esc(p.addr)} \u00b7 ${p.d < 0.1 ? 'under 0.1' : p.d.toFixed(1)} mi${p.tel ? '\n' + esc(niceTel(p.tel)) : ''}</div><div class="small">${st}</div></div>
        <div class="a">${p.tel ? `<a class="lnk small" href="tel:+1${p.tel}">Call</a>` : ''}${dir ? `<button class="lnk small" data-fc="check" data-k="${k}">Check in ${esc(dir.name)}</button>` : ''}<button class="lnk small" data-fc="save" data-k="${k}">${s ? 'Update network' : 'Save to doctors'}</button></div></div>`;
    }).join(''));
    FC.shown += next.length; $('#fcMore').hidden = FC.shown >= FC.res.length;
  }
  const NET = { in: 'In network', out: 'Out of network', unk: 'Not checked yet' };
  function netLine(d) { if (!d.network || d.network === 'unk') return d.npi ? 'Network not confirmed with your plan' : ''; return NET[d.network] + (d.network_plan ? ' for ' + d.network_plan : '') + (d.network_on ? ', as your plan said on ' + new Date(d.network_on + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''); }
  function netTag(d) {
    if (!d.network || d.network === 'unk') return '<span class="tag">Network not confirmed</span>';
    const on = d.network_on ? ' \u00b7 plan said on ' + esc(new Date(d.network_on + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })) : '';
    return `<span class="tag ${d.network === 'in' ? 'ok' : 'bad'}">${esc(NET[d.network])}${on}</span>`;
  }
  async function saveProv(p) {
    const ex = items.find(x => x.kind === 'doctor' && x.member_id === FC.m.id && x.data.npi === p.npi);
    const ins = FC.ins.data, plan = ins.payer_name || ins.plan || 'your plan';
    const v = await ask(ex ? 'Update network for ' + p.name : 'Save ' + p.name, [['network', 'What did ' + plan + ' say?', 'select', 1, [['unk', 'I haven\u2019t checked yet'], ['in', 'In network for my plan'], ['out', 'Out of network for my plan']]], ['network_on', 'Date the plan told you', 'date']], { network: ex ? ex.data.network || 'unk' : 'unk', network_on: localDay() }, 'Save', 'Save only what your plan\u2019s directory or member services told you. Networks change, so check again before each new visit.');
    if (!v) return;
    const data = { ...(ex ? ex.data : { name: p.name, specialty: p.spec, practice: p.addr, phone: niceTel(p.tel), npi: p.npi }), network: v.network, network_plan: plan };
    if (v.network === 'unk') delete data.network_on; else data.network_on = v.network_on || localDay();
    const r = ex ? await sb.from('items').update({ data }).eq('id', ex.id) : await sb.from('items').insert({ member_id: FC.m.id, kind: 'doctor', data });
    if (r.error) return fail(r.error);
    log(ex ? 'Updated network status' : 'Saved provider from search', first(FC.m.full_name));
    await loadAll(); toast(ex ? 'Network status saved' : p.name + ' saved to doctors');
    $('#fcRows').innerHTML = ''; const n = FC.shown; FC.shown = 0; while (FC.shown < n) moreFind();
  }
  async function onFindClick(e) {
    const t = e.target.closest('[data-fc]'); if (!t) { if (e.target === findDlg()) findDlg().close(); return; }
    const a = t.dataset.fc, p = FC.res[+t.dataset.k];
    if (a === 'home' || a === 'here' || a === 'sethome') {
      const f = $('#fcForm');
      if (a === 'home') { f.zip.value = home().zip; return runFind(); }
      if (a === 'sethome') { findDlg().close(); return editHome(); }
      if (!navigator.geolocation) return toast('Location isn\u2019t available on this device');
      toast('Finding your location\u2026');
      navigator.geolocation.getCurrentPosition(async pos => {
        try { const zs = await zipsNear(pos.coords.latitude, pos.coords.longitude, 10); if (!zs.length) return toast('We couldn\u2019t match your location to a ZIP code'); f.zip.value = zs[0].z; runFind(); } catch (err) { fail(err); }
      }, () => toast('Location is off. Using the ZIP code instead.'), { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
      return;
    }
    if (a === 'close') return findDlg().close();
    if (a === 'check' && p) {
      const dir = planDir(FC.ins.data);
      try { await navigator.clipboard.writeText(p.name.replace(/,.*$/, '')); toast('Name copied. Paste it into ' + dir.name + '\u2019s search.'); } catch (err) { }
      if (NAT) { e.preventDefault(); await NAT.Browser.open({ url: dir.url, presentationStyle: 'popover' }); } else { const w = window.open(dir.url, '_blank', 'noopener'); if (w) w.opener = null; }
      log('Opened plan directory', dir.name);
    } else if (a === 'dir' && NAT) { e.preventDefault(); await NAT.Browser.open({ url: t.href, presentationStyle: 'popover' }); }
    else if (a === 'save' && p) { try { await saveProv(p); } catch (err) { fail(err); } }
  }

  const MEMBER_FIELDS = () => [['full_name', 'Full name', 'text', 1], ['relationship', 'Relationship to you', 'select', 1, Object.entries(REL)], ['birth_date', 'Date of birth', 'date'], ['notes', 'Notes', 'area']];
  async function addMember(self) {
    const v = await ask(self ? 'Add yourself' : 'Add a family member', MEMBER_FIELDS(), self ? { full_name: (user.user_metadata || {}).display_name || '', relationship: 'self' } : { relationship: 'child' }, 'Add');
    if (!v) return;
    const { data, error } = await sb.from('members').insert({ full_name: v.full_name, relationship: v.relationship, birth_date: v.birth_date || null, notes: v.notes || null }).select().single();
    if (error) return fail(error);
    cur = data.id; log('Added family member', first(v.full_name)); await loadAll(); toast(first(v.full_name) + ' added');
  }

  async function onFamilyClick(e) {
    const t = e.target.closest('[data-mid],[data-act]'); if (!t) return;
    if (t.dataset.mid) { cur = t.dataset.mid; return renderFamily(); }
    const m = members.find(x => x.id === cur), act = t.dataset.act;
    try {
      if (act === 'editMember') {
        const v = await ask('Edit ' + first(m.full_name), MEMBER_FIELDS(), m); if (!v) return;
        const { error } = await sb.from('members').update({ full_name: v.full_name, relationship: v.relationship, birth_date: v.birth_date || null, notes: v.notes || null }).eq('id', m.id);
        if (error) return fail(error); log('Edited family member', first(v.full_name)); await loadAll();
      } else if (act === 'delMember') {
        if (!await confirmBox('Remove ' + m.full_name + '?', 'This deletes their profile, everything listed under it and their uploaded documents.', 'Remove')) return;
        const paths = docs.filter(x => x.member_id === m.id).map(x => x.storage_path);
        if (paths.length) { const r = await sb.storage.from(BUCKET).remove(paths); if (r.error) return fail(r.error); }
        const { error } = await sb.from('members').delete().eq('id', m.id); if (error) return fail(error);
        log('Removed family member', first(m.full_name)); cur = null; await loadAll(); toast('Removed');
      } else if (act === 'addItem' || act === 'editItem') {
        const it = act === 'editItem' ? items.find(x => x.id === t.dataset.id) : null;
        const kind = it ? it.kind : t.dataset.kind, K = KINDS[kind];
        const v = await ask((it ? 'Edit ' : 'Add ') + K.one + ' for ' + first(m.full_name), K.fields, it ? it.data : {}); if (!v) return;
        let data = v;
        if (it) {
          // Keep fields the form doesn't show (insurer ID, last check), and note when amounts were edited by hand.
          data = { ...it.data };
          const AMT = ['ded', 'ded_met', 'oop', 'oop_met'];
          if (kind === 'insurance' && AMT.some(k => String(it.data[k] || '') !== String(v[k] || ''))) { data.src = 'you'; delete data.ded_fam; delete data.ded_fam_met; delete data.oop_fam; delete data.oop_fam_met; }
          Object.keys(v).forEach(k => { if (v[k]) data[k] = v[k]; else delete data[k]; });
        } else Object.keys(v).forEach(k => { if (!v[k]) delete v[k]; });
        const r = it ? await sb.from('items').update({ data }).eq('id', it.id) : await sb.from('items').insert({ member_id: m.id, kind, data });
        if (r.error) return fail(r.error); log((it ? 'Edited ' : 'Added ') + K.one, first(m.full_name)); await loadAll();
      } else if (act === 'qr') {
        if (!m) return addMember(true);
        showQR(m, false);
      } else if (act === 'ics') {
        const it = items.find(x => x.id === t.dataset.id); if (it) icsFor(it, m);
      } else if (act === 'sendSum') {
        // Hand the appointment to Jerry's summary page (on-device storage only), then open its send panel.
        const it = items.find(x => x.id === t.dataset.id); if (!it || !m) return;
        const J = jerryData(m.id), old = J.visit || {}; J.entries = J.entries || [];
        J.visit = Object.assign(old.date === it.data.date ? old : {}, { date: it.data.date, with: it.data.with || old.with || '', reason: it.data.reason || old.reason || '' }); delete J.visit.sample;
        try { localStorage.setItem('ccJB:v1:' + m.id, JSON.stringify(J)); } catch (e) {}
        location.href = 'jerry-summary.html?m=' + encodeURIComponent(m.id) + '#send';
      } else if (act === 'addAppt') {
        const v = await ask('Add an appointment for ' + first(m.full_name), [['date', 'Date', 'date', 1], ['time', 'Time', 'time'], ['with', 'With (doctor or clinic)'], ['where', 'Where'], ['reason', 'Reason']], {}, 'Save'); if (!v) return;
        Object.keys(v).forEach(k => { if (!v[k]) delete v[k]; });
        const r = await sb.from('items').insert({ member_id: m.id, kind: 'visit', data: v }); if (r.error) return fail(r.error);
        log('Added appointment', first(m.full_name)); await loadAll(); toast('Appointment saved');
      } else if (act === 'bookTest') {
        if (m) await openBook(m);
      } else if (act === 'cancelTest') {
        const it = items.find(x => x.id === t.dataset.id); if (it) await cancelTest(it, m);
      } else if (act === 'editHome') {
        await editHome();
      } else if (act === 'jerry') {
        location.href = 'jerry.html' + (m ? '?m=' + encodeURIComponent(m.id) : '');
      } else if (act === 'addMember') {
        await addMember(members.length === 0);
      } else if (act === 'qUpload') {
        if (!m) return addMember(true);
        if (NAT) await scanDoc(); else { const u = $('#upFile'); if (u) u.click(); }
      } else if (act === 'qCheck' || act === 'qUrgent') {
        if (!m) return addMember(true);
        const p = primaryIns(items.filter(x => x.member_id === m.id));
        if (act === 'qUrgent') return openFind(m, p || { data: {} }, 'c_urgent');
        if (!p) { toast('Add ' + first(m.full_name) + '\u2019s insurance first'); show('family'); const b = $('#memBody [data-kind="insurance"]'); if (b) b.click(); return; }
        if (BEN) await checkBen(p, m); else toast('Benefit checks aren\u2019t switched on yet');
      } else if (act === 'findCare') {
        const it = items.find(x => x.id === t.dataset.id); if (it) openFind(m, it, t.dataset.chip);
      } else if (act === 'pickPayer' || act === 'checkBen') {
        const it = items.find(x => x.id === t.dataset.id); if (!it) return;
        if (act === 'pickPayer') await pickPayer(it); else await checkBen(it, m);
      } else if (act === 'delItem') {
        const it = items.find(x => x.id === t.dataset.id), K = KINDS[it.kind];
        if (!await confirmBox('Delete this ' + K.one + '?', 'It will be removed from ' + first(m.full_name) + '\u2019s profile.')) return;
        const { error } = await sb.from('items').delete().eq('id', it.id); if (error) return fail(error);
        if (NAT) await stopReminder(it.id);
        log('Deleted ' + K.one, first(m.full_name)); await loadAll();
      } else if (act === 'openDoc') {
        const d = docs.find(x => x.id === t.dataset.id);
        const w = NAT ? null : window.open('', '_blank'); if (w) w.opener = null;
        const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(d.storage_path, 120);
        if (NAT && !error) { await NAT.Browser.open({ url: data.signedUrl, presentationStyle: 'popover' }); log('Opened document', d.name); return; }
        if (error) { if (w) w.close(); return fail(error); }
        if (w) w.location = data.signedUrl; else location.assign(data.signedUrl);
        log('Opened document', d.name);
      } else if (act === 'scan') {
        await scanDoc();
      } else if (act === 'remind') {
        await setReminder(items.find(x => x.id === t.dataset.id), m);
      } else if (act === 'unremind') {
        await stopReminder(t.dataset.id); toast('Reminder stopped'); renderFamily();
      } else if (act === 'delDoc') {
        const d = docs.find(x => x.id === t.dataset.id);
        if (!await confirmBox('Delete ' + d.name + '?', 'The file is permanently removed.')) return;
        const r = await sb.storage.from(BUCKET).remove([d.storage_path]); if (r.error) return fail(r.error);
        const { error } = await sb.from('documents').delete().eq('id', d.id); if (error) return fail(error);
        log('Deleted document', d.name); await loadAll();
      }
    } catch (err) { fail(err); }
  }

  async function upload(inp) {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 10485760) { inp.value = ''; return toast('That file is over 10 MB.'); }
    return uploadFile(f, inp);
  }
  async function uploadFile(f, inp = { value: '' }) {
    const m = members.find(x => x.id === cur);
    const safe = f.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'file';
    const path = `${user.id}/${m.id}/${crypto.randomUUID()}-${safe}`;
    toast('Uploading…');
    const up = await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type || 'application/octet-stream', upsert: false });
    if (up.error) { inp.value = ''; return fail(up.error); }
    const { error } = await sb.from('documents').insert({ member_id: m.id, name: f.name.slice(0, 200), mime: f.type, size_bytes: f.size, storage_path: path });
    if (error) { await sb.storage.from(BUCKET).remove([path]); return fail(error); }
    log('Uploaded document', f.name); await loadAll(); toast('Uploaded');
  }

  // ---------- activity ----------
  async function renderActivity() {
    const { data, error } = await sb.from('activity').select('*').order('at', { ascending: false }).limit(200);
    if (error) return fail(error);
    $('#actList').innerHTML = data.length ? data.map(a => `<li><time>${fmt(a.at)}</time><span>${esc(a.action)}${a.detail ? ' · ' + esc(a.detail) : ''}</span></li>`).join('') : '<li class="empty">No activity yet.</li>';
  }

  // ---------- settings ----------
  async function renderSettings() {
    $('#acctLine').textContent = 'Signed in as ' + user.email;
    if (NAT) renderDevice();
    $('#fName').elements.name.value = (user.user_metadata || {}).display_name || '';
    { const h = home(); $('#homeSet').textContent = h ? homeFull(h) : 'Not added yet.'; $('#homeBtn').textContent = h ? 'Change home address' : 'Add home address'; }
    const box = $('#mfaBox'), st = $('#mfaState');
    const fs = await sb.auth.mfa.listFactors();
    const ver = (fs.data && fs.data.totp || []).filter(f => f.status === 'verified');
    if (ver.length) {
      st.innerHTML = '<span class="tag ok">On</span> You\u2019ll enter a code from your authenticator app each time you sign in.';
      box.innerHTML = '<button class="btn ghost sm" id="mfaOff">Turn off</button>';
      $('#mfaOff').onclick = async () => {
        if (!await confirmBox('Turn off two-step verification?', 'Your account will only be protected by your password.', 'Turn off')) return;
        const r = await sb.auth.mfa.unenroll({ factorId: ver[0].id }); if (r.error) return fail(r.error);
        log('Turned off two-step verification'); renderSettings();
      };
    } else {
      st.textContent = 'Recommended. Use an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.';
      box.innerHTML = '<button class="btn sm" id="mfaOn">Set up two-step verification</button>';
      $('#mfaOn').onclick = async () => {
        const all = (fs.data && fs.data.all) || [];
        for (const f of all) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
        const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'CollectCare ' + Date.now() });
        if (error) return fail(error);
        box.innerHTML = `<p class="small">1. Scan this code with your authenticator app.</p><img class="qr" alt="QR code for your authenticator app" src="${esc(data.totp.qr_code)}"><p class="small mut">Can\u2019t scan? Enter this key: <code>${esc(data.totp.secret)}</code></p><form id="fMfaOn" class="row-f"><label>2. Enter the 6-digit code<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><button class="btn">Turn on</button></form>`;
        $('#fMfaOn').onsubmit = async e => {
          e.preventDefault();
          const r = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code: e.target.code.value.trim() });
          if (r.error) return toast('That code didn\u2019t work. Try the newest one.');
          log('Turned on two-step verification'); toast('Two-step verification is on'); renderSettings();
        };
      };
    }
  }

  async function exportData() {
    const signed = {};
    for (const d of docs) { const r = await sb.storage.from(BUCKET).createSignedUrl(d.storage_path, 3600); if (!r.error) signed[d.id] = r.data.signedUrl; }
    const out = { exported_at: new Date().toISOString(), account: { email: user.email, name: (user.user_metadata || {}).display_name || null },
      note: 'Document links expire one hour after export.',
      family: members.map(m => ({ name: m.full_name, relationship: m.relationship, birth_date: m.birth_date, notes: m.notes,
        records: ORDER.reduce((o, k) => { const l = items.filter(x => x.member_id === m.id && x.kind === k).map(x => x.data); if (l.length) o[KINDS[k].label] = l; return o; }, {}),
        documents: docs.filter(x => x.member_id === m.id).map(x => ({ name: x.name, uploaded: x.created_at, link: signed[x.id] || null })) })) };
    const fname = 'collectcare-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
    if (NAT) {
      const w = await NAT.Filesystem.writeFile({ path: fname, data: JSON.stringify(out, null, 2), directory: 'CACHE', encoding: 'utf8' });
      await NAT.Share.share({ title: 'My CollectCare data', url: w.uri }).catch(() => { });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
      a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    }
    log('Downloaded my data');
  }

  async function deleteAccount() {
    if (!await confirmBox('Delete your CollectCare account?', 'Every family profile, record and document will be permanently deleted.', 'Delete forever', 'DELETE')) return;
    try {
      const paths = docs.map(d => d.storage_path);
      for (let i = 0; i < paths.length; i += 100) { const r = await sb.storage.from(BUCKET).remove(paths.slice(i, i + 100)); if (r.error) throw r.error; }
      const { error } = await sb.rpc('delete_my_account'); if (error) throw error;
      await sb.auth.signOut(); authMsg('Your account and everything in it has been deleted.', false);
    } catch (e) { fail(e); }
  }

  // ---------- admin ----------
  function newCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(8)); const s = [...b].map(x => A[x % A.length]).join(''); return 'CC-' + s.slice(0, 4) + '-' + s.slice(4); }
  function inviteLink(c) { return WEB + '?invite=' + encodeURIComponent(c); }
  async function renderAdmin() {
    const [inv, acc] = await Promise.all([sb.from('invites').select('*').order('created_at', { ascending: false }), sb.rpc('admin_beta_accounts')]);
    if (inv.error) return fail(inv.error);
    const now = Date.now();
    $('#invTbl').innerHTML = '<tr><th>Code</th><th>For</th><th>Used</th><th>Expires</th><th>Status</th><th></th></tr>' + inv.data.map(i => {
      const st = i.revoked ? '<span class="tag bad">Revoked</span>' : new Date(i.expires_at) < now ? '<span class="tag">Expired</span>' : i.uses >= i.max_uses ? '<span class="tag ok">Used</span>' : '<span class="tag ac">Open</span>';
      return `<tr><td><code>${esc(i.code)}</code></td><td>${esc(i.note || '')}${i.email ? '<br><span class="mut small">' + esc(i.email) + '</span>' : ''}</td><td>${i.uses}/${i.max_uses}</td><td>${fmt(i.expires_at)}</td><td>${st}</td><td>${!i.revoked && i.uses < i.max_uses ? `<button class="lnk small" data-copy="${esc(i.code)}">Copy link</button><button class="lnk small" data-revoke="${esc(i.code)}">Revoke</button>` : ''}</td></tr>`;
    }).join('');
    $('#accTbl').innerHTML = acc.error ? '<tr><td>' + esc(acc.error.message) + '</td></tr>' : '<tr><th>Name</th><th>Email</th><th>Joined</th><th>Last sign-in</th><th>Invite</th><th>Profiles</th></tr>' + acc.data.map(a => `<tr><td>${esc(a.display_name || '')}</td><td>${esc(a.email)}${a.confirmed ? '' : ' <span class="tag">Unconfirmed</span>'}</td><td>${fmt(a.joined)}</td><td>${a.last_sign_in ? fmt(a.last_sign_in) : '—'}</td><td><code>${esc(a.invite_code || '')}</code></td><td>${a.family_members}</td></tr>`).join('');
  }
  async function copy(t, msg = 'Invite link copied') { try { await navigator.clipboard.writeText(t); toast(msg); } catch (e) { toast(t); } }

  // ---------- iPhone app only: Face ID lock, camera scan, medication reminders ----------
  let unlockedOnce = false, hiddenAt = 0;
  function lockUi() { $('#lock').hidden = false; document.body.classList.add('locked'); }
  function unlockUi() { const l = $('#lock'); if (l) l.hidden = true; document.body.classList.remove('locked'); }
  async function unlock() {
    try {
      await NAT.BiometricAuthNative.internalAuthenticate({ reason: 'Unlock CollectCare', cancelTitle: 'Cancel', allowDeviceCredential: true, iosFallbackTitle: 'Use passcode' });
      unlockedOnce = true; unlockUi(); resetIdle(); return true;
    } catch (e) { lockUi(); return false; }
  }
  async function bioName() {
    try { const r = await NAT.BiometricAuthNative.checkBiometry(); return r.biometryType === 2 ? 'Touch ID' : r.biometryType === 4 ? 'Optic ID' : 'Face ID'; } catch (e) { return 'Face ID'; }
  }
  async function renderDevice() {
    const box = $('#devBox'); if (!box) return; box.hidden = false;
    const name = await bioName(), on = localStorage.getItem('cc_faceid') === '1';
    $('#bioName').textContent = name;
    $('#bioState').innerHTML = on ? '<span class="tag ok">On</span> CollectCare asks for ' + esc(name) + ' when it opens and after a minute in the background.' : 'Lock the app with ' + esc(name) + ' or your iPhone passcode.';
    $('#bioBtn').textContent = on ? 'Turn off' : 'Turn on ' + name;
    $('#bioBtn').className = on ? 'btn ghost sm' : 'btn sm';
    const n = Object.keys(rems()).length;
    $('#remState').textContent = n ? n + ' daily medication reminder' + (n > 1 ? 's' : '') + ' on this iPhone. Reminders stay on this device and never name the medication on your lock screen.' : 'Add a daily reminder from any medication with Remind me. Reminders stay on this device.';
  }
  async function toggleBio() {
    if (localStorage.getItem('cc_faceid') === '1') { localStorage.removeItem('cc_faceid'); log('Turned off app lock'); return renderDevice(); }
    try {
      await NAT.BiometricAuthNative.internalAuthenticate({ reason: 'Turn on app lock', cancelTitle: 'Cancel', allowDeviceCredential: true, iosFallbackTitle: 'Use passcode' });
      localStorage.setItem('cc_faceid', '1'); unlockedOnce = true; log('Turned on app lock'); toast('App lock is on');
    } catch (e) { toast('App lock was not turned on.'); }
    renderDevice();
  }
  async function scanDoc() {
    const m = members.find(x => x.id === cur); if (!m) return;
    let p;
    try { p = await NAT.Camera.getPhoto({ source: 'CAMERA', resultType: 'base64', quality: 82, width: 2400, correctOrientation: true, saveToGallery: false }); }
    catch (e) { if (!/cancel/i.test(e.message || '')) toast('Camera unavailable. Allow camera access for CollectCare in Settings.'); return; }
    const bin = atob(p.base64String), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const fmtx = (p.format || 'jpeg').toLowerCase(), type = fmtx === 'png' ? 'image/png' : 'image/jpeg';
    const v = await ask('Name this scan', [['name', 'Name', 'text', 1]], { name: 'Scan ' + new Date().toLocaleDateString() }, 'Upload'); if (!v) return;
    const f = new File([u], v.name.replace(/[\\/]/g, '-') + (type === 'image/png' ? '.png' : '.jpg'), { type });
    if (f.size > 10485760) return toast('That photo is over 10 MB.');
    await uploadFile(f);
  }
  function rems() { try { return JSON.parse(localStorage.getItem('cc_rem') || '{}'); } catch (e) { return {}; } }
  function saveRems(r) { localStorage.setItem('cc_rem', JSON.stringify(r)); }
  function remBtn(x) { const r = rems()[x.id]; return r ? `<button class="lnk small" data-act="unremind" data-id="${x.id}">Stop ${esc(r.label)} reminder</button>` : `<button class="lnk small" data-act="remind" data-id="${x.id}">Remind me</button>`; }
  async function setReminder(it, m) {
    const v = await ask('Daily reminder', [['time', 'Time', 'time', 1]], { time: '08:00' }, 'Set reminder', 'Your lock screen will say \u201cMedication reminder for ' + esc(first(m.full_name)) + '\u201d without naming the medication.'); if (!v || !v.time) return;
    let perm = await NAT.LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await NAT.LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return toast('Allow notifications for CollectCare in iPhone Settings.');
    const [hh, mm] = v.time.split(':').map(Number), r = rems(), nid = Math.floor(Math.random() * 2e9) + 1;
    if (r[it.id]) await NAT.LocalNotifications.cancel({ notifications: [{ id: r[it.id].nid }] });
    await NAT.LocalNotifications.schedule({ notifications: [{ id: nid, title: 'CollectCare', body: 'Medication reminder for ' + first(m.full_name), schedule: { on: { hour: hh, minute: mm }, allowWhileIdle: true } }] });
    r[it.id] = { nid, label: new Date(2000, 0, 1, hh, mm).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }; saveRems(r);
    log('Set a medication reminder', first(m.full_name)); toast('Reminder set for ' + r[it.id].label + ' every day'); renderFamily();
  }
  async function stopReminder(id) { const r = rems(); if (!r[id]) return; try { await NAT.LocalNotifications.cancel({ notifications: [{ id: r[id].nid }] }); } catch (e) { } delete r[id]; saveRems(r); }
  function clearReminders() { const r = rems(), ids = Object.values(r).map(x => ({ id: x.nid })); if (ids.length) NAT.LocalNotifications.cancel({ notifications: ids }).catch(() => { }); localStorage.removeItem('cc_rem'); }
  function wireNative() {
    document.documentElement.classList.add('native');
    $('#bioBtn').addEventListener('click', toggleBio);
    $('#lockBtn').addEventListener('click', unlock);
    $('#lockOut').addEventListener('click', async () => { unlockUi(); await sb.auth.signOut(); });
    NAT.App.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) { hiddenAt = Date.now(); if (user && localStorage.getItem('cc_faceid') === '1') document.body.classList.add('shield'); return; }
      document.body.classList.remove('shield');
      if (user && localStorage.getItem('cc_faceid') === '1' && hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) { lockUi(); await unlock(); }
    });
  }

  // ---------- wiring ----------
  function wire() {
    $$('#nav .lnk[data-view]').forEach(b => b.addEventListener('click', async () => {
      const v = b.dataset.view; show(v);
      try { if (v === 'activity') await renderActivity(); if (v === 'settings') await renderSettings(); if (v === 'admin') await renderAdmin(); if (v === 'family') await loadAll(); } catch (e) { fail(e); }
    }));
    $('#vFamily').addEventListener('click', onFamilyClick);
    $('#bookDlg').addEventListener('click', e => onBookClick(e).catch(fail));
    $('#findDlg').addEventListener('click', e => onFindClick(e).catch(fail));
    $('#dsk').addEventListener('click', e => {
      const j = e.target.closest('[data-jump]'), v = e.target.closest('[data-view]');
      if (j) { e.preventDefault(); const go = () => { const el = document.getElementById(j.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; if ($('#vFamily').hidden) { show('family'); setTimeout(go, 30); } else go(); $$('#dnav a').forEach(a => a.classList.toggle('on', a === j)); return; }
      if (v) { e.preventDefault(); const b = $('#nav .lnk[data-view="' + v.dataset.view + '"]'); if (b) b.click(); return; }
      if (e.target.closest('#dOut')) return $('#signOut').click();
      if (e.target.closest('[data-act]')) { if ($('#vFamily').hidden) show('family'); onFamilyClick(e); }
    });
    $('#addSelf').addEventListener('click', () => addMember(true));
    $('#homeBtn').addEventListener('click', () => editHome().catch(fail));
    $('#export').addEventListener('click', () => exportData().catch(fail));
    $('#delAcct').addEventListener('click', deleteAccount);
    $('#fName').addEventListener('submit', async e => {
      e.preventDefault(); const n = e.target.name.value.trim().slice(0, 120);
      const r = await sb.auth.updateUser({ data: { display_name: n } }); if (r.error) return fail(r.error);
      await sb.from('profiles').update({ display_name: n }).eq('id', user.id);
      user = r.data.user; log('Updated display name'); toast('Saved');
    });
    $('#fInv').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, code = newCode();
      const days = Math.min(90, Math.max(1, +f.days.value || 30));
      const { error } = await sb.from('invites').insert({ code, note: f.note.value.trim() || null, email: f.email.value.trim() || null, max_uses: Math.min(50, Math.max(1, +f.max.value || 1)), expires_at: new Date(Date.now() + days * 864e5).toISOString(), created_by: user.id });
      if (error) return fail(error);
      $('#invNew').innerHTML = `<div class="newinv"><b>Invite created:</b> <code>${esc(code)}</code><br><span class="small">Link: ${esc(inviteLink(code))}</span><br><button class="btn sm" data-copy="${esc(code)}">Copy link</button></div>`;
      f.reset(); f.max.value = 1; f.days.value = 30; log('Created invite', code); renderAdmin();
    });
    $('#vAdmin').addEventListener('click', async e => {
      const c = e.target.closest('[data-copy]'); if (c) return copy(inviteLink(c.dataset.copy));
      const r = e.target.closest('[data-revoke]'); if (r) {
        if (!await confirmBox('Revoke ' + r.dataset.revoke + '?', 'Nobody will be able to sign up with this code.', 'Revoke')) return;
        const { error } = await sb.from('invites').update({ revoked: true }).eq('code', r.dataset.revoke); if (error) return fail(error);
        log('Revoked invite', r.dataset.revoke); renderAdmin();
      }
    });
  }

  // ---------- start ----------
  const C = window.CC_CONFIG || {};
  if (!C.url || !C.anonKey || !window.supabase) { show('setup'); return; }
  // Read the reset/confirm link details before Supabase clears them from the address bar.
  const LP = new URLSearchParams((location.hash || '').replace(/^#/, '') + '&' + location.search.replace(/^\?/, ''));
  let recovering = LP.get('type') === 'recovery';
  const linkErr = LP.get('error_code') || LP.get('error');
  sb = window.supabase.createClient(C.url, C.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  wire(); initAuthForms(); if (NAT) wireNative();
  sb.auth.onAuthStateChange((evt, session) => {
    if (evt === 'PASSWORD_RECOVERY') { recovering = true; $('#nav').hidden = true; show('auth'); authTab('reset'); authMsg('Choose a new password (at least 12 characters), then select Save password.', false); return; }
    if (evt === 'SIGNED_OUT') { if (NAT) { clearReminders(); localStorage.removeItem('cc_faceid'); unlockUi(); } user = null; members = []; items = []; docs = []; clearTimeout(idleT); $('#nav').hidden = true; show('auth'); authTab('in'); }
  });
  if (linkErr) {
    history.replaceState(null, '', location.pathname);
    show('auth'); authTab('in');
    authMsg(/expired|otp|invalid|denied/i.test(linkErr + ' ' + (LP.get('error_description') || ''))
      ? 'That email link has expired or was already used. Links work once, for 1 hour, and only the newest one works. Enter your email and select Forgot password? to get a fresh link.'
      : 'That link didn\u2019t work: ' + (LP.get('error_description') || linkErr).replace(/\+/g, ' '));
  } else {
    sb.auth.getSession().then(r => {
      if (recovering) { $('#nav').hidden = true; show('auth'); authTab('reset'); authMsg('Choose a new password (at least 12 characters), then select Save password.', false); return; }
      enter(r.data.session);
    }).catch(() => show('auth'));
  }
})();
