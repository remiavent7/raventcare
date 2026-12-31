/* CollectCare investor demo. Stands in for the secure server used by the private beta.
   Everything here is a made-up sample family (the Yates family) stored only in this browser.
   No real patient data, no network calls to any database. */
(function () {
  'use strict';
  var KEY = 'ccTry:v7';
  var DAY = 864e5;
  function ymd(off) { var d = new Date(Date.now() + (off || 0) * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function iso(off) { return new Date(Date.now() + (off || 0) * DAY).toISOString(); }
  var Y = new Date().getFullYear();
  var nid = 1000; function id(p) { return (p || 'x') + '-' + (++nid).toString(36) + Math.random().toString(36).slice(2, 6); }

  function seed() {
    var M = {
      chris: { id: 'm-chris', full_name: 'Chris Yates', relationship: 'self', birth_date: '1982-03-14', notes: 'Account owner. Manages care for the whole family.' },
      colin: { id: 'm-colin', full_name: 'Colin Yates', relationship: 'spouse', birth_date: '1980-06-02', notes: 'Breast cancer survivor (2021), no evidence of disease. Yearly oncology follow-up and mammogram.' },
      chayanne: { id: 'm-chayanne', full_name: 'Chayanne Yates', relationship: 'child', birth_date: '2007-09-21', notes: 'Age 19, in college. As an adult she controls her own health records and shares only her insurance card and emergency contacts with the family.' },
      christian: { id: 'm-christian', full_name: 'Christian Yates', relationship: 'child', birth_date: '2011-01-19', notes: 'Age 15. Moderate Crohn\u2019s disease (ileum and colon), diagnosed March 2024. Infusion every 8 weeks plus weekly medication. ER visit and 2-night hospital stay for a flare in October; now in remission. 504 plan at Wilson High.' },
      margaret: { id: 'm-margaret', full_name: 'Margaret Yates', relationship: 'parent', birth_date: '1947-04-30', notes: 'Chris\u2019s mother, 79. Lives with the family. Mild memory loss, AFib and type 2 diabetes. Chris has healthcare power of attorney.' }
    };
    var order = ['chris', 'colin', 'chayanne', 'christian', 'margaret'];
    var members = order.map(function (k, i) { var m = M[k]; m.created_at = iso(-400 + i); return m; });
    var items = [], t = -399;
    function add(who, kind, data) { items.push({ id: id('i'), member_id: M[who].id, kind: kind, data: data, created_at: iso(t += 0.01) }); }
    var anthem = { plan: 'Bronze 60 HDHP PPO', type: 'Medical', payer_name: 'Anthem Blue Cross', payer_id: '040', group: 'LB-20417', phone: '(800) 555-0142',
      ded: '7200', oop: '7200', year_start: Y + '-01-01', c_pcp: '$0 after deductible', c_spec: '$0 after deductible', c_urgent: '$0 after deductible', c_er: '$0 after deductible', c_tele: '$0', c_rx: '$0 after deductible', c_ther: '$0 after deductible', coins: '0%',
      src: 'insurer', coverage: 'active', checked_at: iso(-1), hsa: '5120' };
    function ins(o) { var d = {}; for (var k in anthem) d[k] = anthem[k]; for (var j in o) d[j] = o[j]; return d; }
    add('chris', 'insurance', ins({ member_id: 'XEB71845203-01', ded: '14400', ded_met: '14400', oop: '14400', oop_met: '14400', notes: 'Amounts shown are the family totals. Family out-of-pocket max $14,400 was met Feb 12, so covered in-network care is $0 for everyone on this plan for the rest of the year.' }));
    add('colin', 'insurance', ins({ member_id: 'XEB71845203-02', holder_name: 'Chris Yates', holder_dob: '1982-03-14', ded_met: '7200', oop_met: '7200' }));
    add('chayanne', 'insurance', ins({ member_id: 'XEB71845203-03', holder_name: 'Chris Yates', holder_dob: '1982-03-14', ded: '14400', ded_met: '14400', oop: '14400', oop_met: '14400', hsa: '', notes: 'Shared by Chayanne. Covered at $0 because the family max is met.' }));
    add('christian', 'insurance', ins({ member_id: 'XEB71845203-04', holder_name: 'Chris Yates', holder_dob: '1982-03-14', ded_met: '7200', oop_met: '7200', notes: 'His January infusion met his own $7,200 max. Infusions, labs, GI visits and medications are $0 for the rest of the year.' }));
    add('margaret', 'insurance', { plan: 'Original Medicare + Plan G', type: 'Medicare', payer_name: 'Medicare', member_id: '4TQ7-RM2-KX58', phone: '1-800-633-4227', ded: '283', ded_met: '283', oop: '', year_start: Y + '-01-01', c_pcp: '$0', c_spec: '$0', c_urgent: '$0', c_er: '$0', src: 'insurer', coverage: 'active', checked_at: iso(-1), notes: 'Part B deductible met. Plan G covers the rest, so her doctor visits are $0.' });
    add('margaret', 'insurance', { plan: 'Part D drug plan', type: 'Medicare Part D', member_id: 'RXD-55021847', notes: 'Yearly drug cap of $2,100 is met. Rest of the year is $0.' });

    // Care team
    add('christian', 'doctor', { name: 'Maya Patel, MD', specialty: 'Pediatric gastroenterology (GI)', practice: 'Miller Children\u2019s & Women\u2019s Hospital, Long Beach', phone: '(562) 555-0110', portal: 'MyChart at Miller Children\u2019s', network: 'in', network_on: ymd(-1), notes: 'Leads his Crohn\u2019s care. Gets his Jerry summary before every infusion.' });
    add('christian', 'doctor', { name: 'Pediatric Infusion Center', specialty: 'Infusion center', practice: 'Miller Children\u2019s, 2801 Atlantic Ave, Long Beach', phone: '(562) 555-0111', network: 'in', network_on: ymd(-1), notes: 'Infliximab every 8 weeks, 3 hours. Labs drawn the same morning.' });
    add('christian', 'doctor', { name: 'Daniel Ruiz, MD', specialty: 'Pediatrics', practice: 'Harbor Pediatrics, Long Beach', phone: '(562) 555-0112', network: 'in', network_on: ymd(-30) });
    add('christian', 'doctor', { name: 'Lena Okafor, RD', specialty: 'Dietitian', practice: 'Pediatric GI nutrition clinic', phone: '(562) 555-0113', network: 'in', network_on: ymd(-30) });
    add('christian', 'doctor', { name: 'Ms. Alvarez, RN', specialty: 'School nurse', practice: 'Wilson High School', phone: '(562) 555-0114', notes: 'Has his emergency card, 504 plan and Dr. Patel\u2019s number.' });
    add('colin', 'doctor', { name: 'Priya Shah, MD', specialty: 'Medical oncology', practice: 'Long Beach cancer center', phone: '(562) 555-0120', portal: 'MyChart', network: 'in', network_on: ymd(-14), notes: 'Yearly follow-up. No evidence of disease since 2021.' });
    add('colin', 'doctor', { name: 'Ellen Park, MD', specialty: 'Primary care', practice: 'Long Beach internal medicine', phone: '(562) 555-0121', network: 'in', network_on: ymd(-60) });
    add('chris', 'doctor', { name: 'Ellen Park, MD', specialty: 'Primary care', practice: 'Long Beach internal medicine', phone: '(562) 555-0121', network: 'in', network_on: ymd(-60) });
    add('chris', 'doctor', { name: 'CVS Pharmacy', specialty: 'Pharmacy', practice: 'Long Beach, open until 10 PM', phone: '(562) 555-0130', network: 'in', network_on: ymd(-1), notes: 'Family pharmacy for all five. Pickup and delivery.' });
    add('margaret', 'doctor', { name: 'Robert Chen, MD', specialty: 'Cardiology (heart)', practice: 'Heart and vascular clinic, Long Beach', phone: '(562) 555-0140', network: 'in', network_on: ymd(-20), notes: 'Watches her AFib.' });
    add('margaret', 'doctor', { name: 'Susan Lee, MD', specialty: 'Neurology (memory)', practice: 'Memory clinic, Long Beach', phone: '(562) 555-0141', network: 'in', network_on: ymd(-20) });
    add('margaret', 'doctor', { name: 'Complete Care Health', specialty: 'Primary care', practice: 'Long Beach', phone: '(562) 555-0142', network: 'in', network_on: ymd(-20) });

    // Medicines
    add('christian', 'medication', { name: 'Infliximab', dose: '5 mg/kg IV', how: 'Every 8 weeks at the infusion center', prescriber: 'Dr. Patel', pharmacy: 'Miller Children\u2019s Infusion Center', notes: 'Next one is coming up. $0 because his max is met.' });
    add('christian', 'medication', { name: 'Methotrexate', dose: '15 mg', how: 'Once a week, Friday nights', prescriber: 'Dr. Patel', pharmacy: 'CVS Long Beach', notes: 'Ready for pickup at CVS. $0.' });
    add('christian', 'medication', { name: 'Folic acid', dose: '1 mg', how: 'Daily, except Fridays', prescriber: 'Dr. Patel', pharmacy: 'CVS Long Beach', notes: 'Auto-refill on.' });
    add('christian', 'medication', { name: 'Ferrous sulfate (iron)', dose: '325 mg', how: 'Daily with orange juice', prescriber: 'Dr. Patel', pharmacy: 'CVS Long Beach', notes: 'For anemia from Crohn\u2019s.' });
    add('christian', 'medication', { name: 'Vitamin D3', dose: '2,000 IU', how: 'Daily', pharmacy: 'Over the counter (HSA)' });
    add('colin', 'medication', { name: 'Anastrozole', dose: '1 mg', how: 'Daily', prescriber: 'Dr. Shah', pharmacy: 'CVS Long Beach', notes: 'Keeps the cancer from coming back. Year 5 of 5.' });
    add('margaret', 'medication', { name: 'Eliquis (apixaban)', dose: '5 mg', how: 'Twice a day', prescriber: 'Dr. Chen', pharmacy: 'CVS Long Beach', notes: 'Blood thinner for AFib, to prevent stroke.' });
    add('margaret', 'medication', { name: 'Donepezil', dose: '10 mg', how: 'Nightly', prescriber: 'Dr. Lee', pharmacy: 'CVS Long Beach' });
    add('margaret', 'medication', { name: 'Metformin', dose: '500 mg', how: 'Twice a day with meals', prescriber: 'Complete Care Health', pharmacy: 'CVS Long Beach' });
    add('margaret', 'medication', { name: 'Metoprolol', dose: '25 mg', how: 'Twice a day', prescriber: 'Dr. Chen', pharmacy: 'CVS Long Beach' });
    add('chris', 'medication', { name: 'Atorvastatin', dose: '20 mg', how: 'Nightly', prescriber: 'Dr. Park', pharmacy: 'CVS Long Beach' });

    // Allergies and conditions
    add('christian', 'allergy', { name: 'Ibuprofen and naproxen (NSAIDs)', reaction: 'Can set off Crohn\u2019s flares. Acetaminophen is OK.', severity: 'Moderate' });
    add('margaret', 'allergy', { name: 'Penicillin', reaction: 'Hives', severity: 'Moderate' });
    add('colin', 'allergy', { name: 'Latex', reaction: 'Skin rash', severity: 'Mild' });
    add('christian', 'condition', { name: 'Crohn\u2019s disease, moderate (ileum and colon)', since: 'March 2024', notes: 'In remission since Nov 18. Last flare in October: ER visit and 2-night stay.' });
    add('christian', 'condition', { name: 'Iron-deficiency anemia', since: '2024', notes: 'Hemoglobin 12.1, almost normal.' });
    add('colin', 'condition', { name: 'Breast cancer, stage 1 (treated)', since: '2021', notes: 'Survivor. No evidence of disease.' });
    add('margaret', 'condition', { name: 'Atrial fibrillation (AFib)', since: '2019', notes: 'Stable on Eliquis.' });
    add('margaret', 'condition', { name: 'Mild memory loss', since: 'Oct 2025' });
    add('margaret', 'condition', { name: 'Type 2 diabetes', since: '2016', notes: 'A1c 7.0%, down from 7.2%.' });
    add('chris', 'condition', { name: 'High cholesterol', since: '2022' });

    // Vaccines
    add('christian', 'vaccine', { name: 'Flu shot', date: ymd(-50), where: 'CVS Long Beach' });
    add('christian', 'vaccine', { name: 'COVID-19', date: ymd(-50), where: 'CVS Long Beach' });
    add('margaret', 'vaccine', { name: 'Flu shot (high dose)', date: ymd(-55), where: 'CVS Long Beach' });
    add('margaret', 'vaccine', { name: 'Shingrix (2 of 2)', date: ymd(-200), where: 'CVS Long Beach' });
    add('colin', 'vaccine', { name: 'Flu shot', date: ymd(-48), where: 'CVS Long Beach' });
    add('chris', 'vaccine', { name: 'Flu shot', date: ymd(-48), where: 'CVS Long Beach' });

    // Visits (past) and appointments (upcoming)
    add('christian', 'visit', { date: ymd(3), time: '08:00', with: 'Pediatric Infusion Center', where: 'Miller Children\u2019s, 2801 Atlantic Ave', reason: 'Infliximab infusion + labs (CRP, calprotectin, drug level)', notes: 'Jerry check-in summary goes to Dr. Patel the night before.' });
    add('christian', 'visit', { date: ymd(10), time: '16:00', mode: 'video', with: 'Maya Patel, MD', where: 'Video visit', reason: 'GI follow-up' });
    add('christian', 'visit', { date: ymd(-17), with: 'Maya Patel, MD', where: 'Miller Children\u2019s GI clinic', reason: 'Labs + GI visit. Remission confirmed.', billed: '1240', paid: '0' });
    add('christian', 'visit', { date: ymd(-53), with: 'Pediatric Infusion Center', where: 'Miller Children\u2019s', reason: 'Infliximab infusion', billed: '9860', paid: '0' });
    add('christian', 'visit', { date: ymd(-63), with: 'Miller Children\u2019s ER + hospital', where: 'Long Beach', reason: 'Crohn\u2019s flare. ER visit and 2-night stay.', billed: '18640', paid: '0', notes: 'Covered in full because his max was already met.' });
    add('christian', 'visit', { date: ymd(-109), with: 'Pediatric Infusion Center', where: 'Miller Children\u2019s', reason: 'Infliximab infusion', billed: '9860', paid: '0' });
    add('christian', 'visit', { date: ymd(-165), with: 'Pediatric Infusion Center', where: 'Miller Children\u2019s', reason: 'Infliximab infusion', billed: '9860', paid: '0' });
    add('christian', 'visit', { date: Y + '-01-13', with: 'Pediatric Infusion Center', where: 'Miller Children\u2019s', reason: 'Infliximab infusion. Met his $7,200 max.', billed: '9860', paid: '7200' });
    add('colin', 'visit', { date: ymd(3), time: '09:30', with: 'Priya Shah, MD', where: 'Long Beach cancer center', reason: 'Yearly oncology follow-up + labs', notes: 'Same morning as Christian\u2019s infusion. Plan the drive.' });
    add('colin', 'visit', { date: Y + '-02-12', with: 'Imaging center', where: 'Long Beach', reason: 'Mammogram + breast MRI. Met her max, so the family max is met.', billed: '8900', paid: '7200' });
    add('margaret', 'visit', { date: ymd(4), time: '09:00', with: 'Robert Chen, MD', where: 'Heart and vascular clinic', reason: 'AFib check and EKG' });
    add('margaret', 'visit', { date: ymd(-45), with: 'Susan Lee, MD', where: 'Memory clinic', reason: 'Memory follow-up', billed: '410', paid: '0' });
    add('chris', 'visit', { date: ymd(-90), with: 'Ellen Park, MD', where: 'Long Beach internal medicine', reason: 'Yearly physical', billed: '320', paid: '0' });

    // Notes
    add('christian', 'note', { title: '504 plan at Wilson High', text: 'Bathroom pass any time, water bottle in class, extra time to make up work, excused for infusion mornings. School nurse has his emergency card.' });
    add('christian', 'note', { title: 'Questions for Dr. Patel', text: 'Can his next infusion move up before Jan 1 while the family max is met? Is his iron high enough to stop the supplement?' });
    add('chayanne', 'note', { title: 'Private by choice', text: 'Chayanne is 19, so she controls her own records. She shares only her insurance card and emergency contacts with the family.' });
    add('chayanne', 'note', { title: 'Emergency contacts', text: 'Chris Yates (562) 555-0101 \u00b7 Colin Yates (562) 555-0102' });
    add('margaret', 'note', { title: 'Caregiver', text: 'Chris has healthcare power of attorney. Colin is backup on weekday afternoons.' });
    add('chris', 'note', { title: 'Use it before Jan 1', text: 'Family max is met, so covered care is $0 until Dec 31. Book: Chayanne\u2019s annual physical, Colin\u2019s dental cleaning, and ask about moving Christian\u2019s February infusion to late December. Spend the $1,240 left in the FSA.' });

    var documents = [
      { id: id('d'), member_id: M.christian.id, name: 'Lab results - CRP and calprotectin.pdf', mime: 'application/pdf', size_bytes: 184220, storage_path: 'docs/labs.html', created_at: iso(-17) },
      { id: id('d'), member_id: M.christian.id, name: '504 plan - Wilson High.pdf', mime: 'application/pdf', size_bytes: 96340, storage_path: 'docs/504.html', created_at: iso(-80) },
      { id: id('d'), member_id: M.christian.id, name: 'Hospital discharge summary - October.pdf', mime: 'application/pdf', size_bytes: 221900, storage_path: 'docs/discharge.html', created_at: iso(-61) },
      { id: id('d'), member_id: M.margaret.id, name: 'Healthcare power of attorney.pdf', mime: 'application/pdf', size_bytes: 140010, storage_path: 'docs/poa.html', created_at: iso(-300) }
    ];
    var activity = [
      ['Checked benefits with Anthem', 'All 4 on the plan active. Family max met.', -1],
      ['CVS: prescription ready', 'Christian \u00b7 methotrexate 15 mg \u00b7 $0', -0.5],
      ['Jerry check-in', 'Christian \u00b7 belly pain 2/10', -0.2],
      ['Sent summary to Dr. Patel', 'Christian \u00b7 pre-infusion summary', -17],
      ['Records updated from MyChart', 'Christian \u00b7 labs from Miller Children\u2019s', -17],
      ['Added a document', 'Hospital discharge summary - October', -61]
    ].map(function (a, i) { return { id: id('a'), action: a[0], detail: a[1], at: iso(a[2]) }; });
    var user = { id: 'demo-user', email: 'chris.yates@example.com', user_metadata: { display_name: 'Chris Yates', home: { line1: '4120 E 7th St', city: 'Long Beach', state: 'CA', zip: '90804', lat: 33.7814, lng: -118.1501 } } };
    return { members: members, items: items, documents: documents, activity: activity, profiles: [{ id: 'demo-user', display_name: 'Chris Yates' }], invites: [], admins: [], user: user };
  }

  function seedJerry() {
    var feel = [4, 4, 3, 4, 4, 5, 4, 3, 4, 4, 4, 5, 4, 4], pain = [2, 1, 3, 2, 2, 1, 2, 3, 2, 2, 1, 1, 2, 2];
    var entries = feel.map(function (f, i) {
      var off = -(feel.length - 1 - i);
      return { id: 'e' + (Date.now() + off * DAY), date: ymd(off), t: '7:' + String(10 + i * 3).padStart(2, '0') + ' PM', feel: f, pain: pain[i], areas: pain[i] ? ['Stomach'] : [], sleep: 8, sq: 'good', energy: f, mood: f >= 4 ? ['Calm'] : ['Stressed'], symptoms: pain[i] >= 3 ? ['Stomach pain', 'Tired'] : [], meds: 'yes', vitals: {}, note: i === feel.length - 1 ? 'Bathroom trips 2 today, no blood. Ready for the infusion.' : '' };
    });
    try { localStorage.setItem('ccJB:v1:m-christian', JSON.stringify({ entries: entries })); } catch (e) { }
    var mg = [3, 4, 3, 4, 4, 3, 4].map(function (f, i) { var off = -(6 - i); return { id: 'g' + i, date: ymd(off), t: '10:00 AM', feel: f, pain: 0, areas: [], sleep: 7, energy: 3, mood: ['Calm'], symptoms: [], meds: 'yes', vitals: { bp: '128/76' }, note: '' }; });
    try { localStorage.setItem('ccJB:v1:m-margaret', JSON.stringify({ entries: mg })); } catch (e) { }
  }

  var DB;
  function load() {
    try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
    if (!DB) { DB = seed(); seedJerry(); save(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } }
  function resetDemo() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ccTry:') === 0 || k.indexOf('ccJB:') === 0 || k === 'cc_zip') localStorage.removeItem(k); }); } catch (e) { }
    load();
  }
  window.CC_DEMO_RESET = function () { resetDemo(); location.reload(); };
  load();

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function Q(table) {
    this.t = table; this.op = 'select'; this.f = []; this.o = null; this.lim = null; this.one = 0; this.ret = false; this.val = null;
  }
  Q.prototype.select = function () { if (this.op !== 'select') this.ret = true; return this; };
  Q.prototype.eq = function (k, v) { this.f.push([k, v]); return this; };
  Q.prototype.order = function (k, o) { this.o = [k, !(o && o.ascending === false)]; return this; };
  Q.prototype.limit = function (n) { this.lim = n; return this; };
  Q.prototype.single = function () { this.one = 1; return this; };
  Q.prototype.maybeSingle = function () { this.one = 2; return this; };
  Q.prototype.insert = function (v) { this.op = 'insert'; this.val = v; return this; };
  Q.prototype.update = function (v) { this.op = 'update'; this.val = v; return this; };
  Q.prototype.delete = function () { this.op = 'delete'; return this; };
  Q.prototype.run = function () {
    var rows = DB[this.t] = DB[this.t] || [], f = this.f, out;
    var match = function (r) { return f.every(function (p) { return r[p[0]] === p[1]; }); };
    if (this.op === 'insert') {
      var arr = Array.isArray(this.val) ? this.val : [this.val], t = this.t;
      out = arr.map(function (v) { var r = clone(v); r.id = r.id || id(t[0]); r.created_at = r.created_at || new Date().toISOString(); if (t === 'activity') r.at = r.at || new Date().toISOString(); rows.push(r); return r; });
      save();
    } else if (this.op === 'update') {
      var val = this.val; out = rows.filter(match); out.forEach(function (r) { for (var k in val) r[k] = clone(val[k]); }); save();
    } else if (this.op === 'delete') {
      out = rows.filter(match); DB[this.t] = rows.filter(function (r) { return !match(r); });
      if (this.t === 'members') { var ids = out.map(function (m) { return m.id; }); DB.items = DB.items.filter(function (i) { return ids.indexOf(i.member_id) < 0; }); DB.documents = DB.documents.filter(function (i) { return ids.indexOf(i.member_id) < 0; }); }
      save();
    } else {
      out = rows.filter(match);
      if (this.o) { var k = this.o[0], asc = this.o[1]; out = out.slice().sort(function (a, b) { var x = String(a[k] || ''), y = String(b[k] || ''); return asc ? x.localeCompare(y) : y.localeCompare(x); }); }
      if (this.lim) out = out.slice(0, this.lim);
    }
    out = clone(out);
    if (this.one) return { data: out[0] || null, error: (this.one === 1 && !out[0]) ? { message: 'Not found' } : null };
    return { data: out, error: null };
  };
  Q.prototype.then = function (a, b) { var self = this; return new Promise(function (res) { setTimeout(function () { res(self.run()); }, 60); }).then(a, b); };

  var blobs = {};
  var listeners = [];
  function session() { return { user: clone(DB.user), access_token: 'demo' }; }
  var client = {
    from: function (t) { return new Q(t); },
    rpc: function () { return Promise.resolve({ data: [], error: null }); },
    functions: {
      invoke: function (name, opt) {
        var b = (opt && opt.body) || {};
        return new Promise(function (res) {
          setTimeout(function () {
            if (b.action === 'payers') return res({ data: { payers: [{ id: '040', name: 'Anthem Blue Cross', elig: 'SUPPORTED' }] }, error: null });
            var it = DB.items.find(function (x) { return x.id === b.item_id; });
            if (it) { it.data.src = 'insurer'; it.data.coverage = 'active'; it.data.checked_at = new Date().toISOString(); save(); }
            var d = it ? it.data : {};
            res({ data: { benefits: { coverage: 'active', ded: d.ded, ded_met: d.ded_met, oop: d.oop, oop_met: d.oop_met, c_pcp: d.c_pcp, c_spec: d.c_spec, c_er: d.c_er, c_rx: d.c_rx } }, error: null });
          }, 900);
        });
      }
    },
    storage: {
      from: function () {
        return {
          upload: function (path, file) { try { blobs[path] = URL.createObjectURL(file); } catch (e) { } return Promise.resolve({ data: { path: path }, error: null }); },
          remove: function () { return Promise.resolve({ data: [], error: null }); },
          createSignedUrl: function (path) { return Promise.resolve({ data: { signedUrl: blobs[path] || path }, error: null }); }
        };
      }
    },
    auth: {
      getSession: function () { return Promise.resolve({ data: { session: session() }, error: null }); },
      getUser: function () { return Promise.resolve({ data: { user: clone(DB.user) }, error: null }); },
      onAuthStateChange: function (cb) { listeners.push(cb); return { data: { subscription: { unsubscribe: function () { } } } }; },
      signOut: function () { window.CC_DEMO_RESET(); return new Promise(function () { }); },
      signInWithPassword: function () { return Promise.resolve({ data: { session: session() }, error: null }); },
      signUp: function () { return Promise.resolve({ data: { session: session() }, error: null }); },
      resetPasswordForEmail: function () { return Promise.resolve({ data: {}, error: null }); },
      updateUser: function (u) {
        if (u && u.data) { for (var k in u.data) DB.user.user_metadata[k] = u.data[k]; save(); }
        if (u && u.password) return Promise.resolve({ data: { user: clone(DB.user) }, error: { message: 'Passwords can\u2019t be changed in the demo.' } });
        return Promise.resolve({ data: { user: clone(DB.user) }, error: null });
      },
      mfa: {
        getAuthenticatorAssuranceLevel: function () { return Promise.resolve({ data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null }); },
        listFactors: function () { return Promise.resolve({ data: { all: [], totp: [] }, error: null }); },
        enroll: function () { return Promise.resolve({ data: null, error: { message: 'Two-step sign-in is turned off in the demo. It works in the real app.' } }); },
        challengeAndVerify: function () { return Promise.resolve({ data: null, error: { message: 'Not available in the demo.' } }); },
        unenroll: function () { return Promise.resolve({ data: null, error: null }); }
      }
    }
  };
  window.supabase = { createClient: function () { return client; } };
})();
