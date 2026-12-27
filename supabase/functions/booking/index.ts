// CollectCare "booking" Edge Function: TEST bookings in NexHealth's demo practice.
// Owner (admins table) only. Sends a made-up patient; no CollectCare member details ever leave.
//
// Secret (Supabase dashboard > Edge Functions > Secrets):
//   NEXHEALTH_API_KEY   NexHealth SANDBOX key only. Do not put a production key here.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = ['https://collectmycare.com', 'https://www.collectmycare.com', 'capacitor://localhost', 'http://localhost:8765'];
const PUBLISHABLE = 'sb_publishable_fPRBvvBb82imUlnNtHFB0w_dehrE01U';
const NEX = 'https://nexhealth.info';
const SAMPLE = { first_name: 'Sample', last_name: 'Patient', email: 'sample.patient@example.com', bio: { date_of_birth: '1990-01-01', phone_number: '2025550143' } };

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
}

let token = { value: '', until: 0 };
async function getToken(key: string) {
  if (token.value && Date.now() < token.until) return token.value;
  const r = await fetch(NEX + '/authenticates', { method: 'POST', headers: { 'Nex-Api-Version': 'v3.0.0', Authorization: key } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.data || !j.data.token) throw new Error('NexHealth did not accept the key (' + r.status + ').');
  token = { value: j.data.token, until: Date.now() + 50 * 60 * 1000 };
  return token.value;
}

Deno.serve(async (req: Request) => {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const send = (body: any, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, 'Content-Type': 'application/json' } });
  try {
    const auth = req.headers.get('Authorization') || '';
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY') || PUBLISHABLE, { global: { headers: { Authorization: auth } } });
    const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
    if (!u || !u.user) return send({ error: 'Please sign in again.' }, 401);
    const { data: adm } = await sb.from('admins').select('user_id').eq('user_id', u.user.id).maybeSingle();
    if (!adm) return send({ error: 'Test booking is only for the owner account.' }, 403);
    const key = Deno.env.get('NEXHEALTH_API_KEY');
    if (!key) return send({ error: 'NexHealth test booking is not turned on yet. Add NEXHEALTH_API_KEY in Supabase.' }, 503);
    const body = await req.json().catch(() => ({}));

    const nex = async (method: string, path: string, q: Record<string, any> = {}, payload?: any) => {
      const url = new URL(NEX + path);
      for (const [k, v] of Object.entries(q)) (Array.isArray(v) ? v : [v]).forEach((x) => url.searchParams.append(k, String(x)));
      const r = await fetch(url, { method, headers: { 'Nex-Api-Version': 'v3.0.0', Authorization: 'Bearer ' + await getToken(key), 'Content-Type': 'application/json' }, body: payload ? JSON.stringify(payload) : undefined });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.code === false) throw new Error('NexHealth said: ' + String([j.error || 'error ' + r.status].flat().join('; ')).slice(0, 200));
      return j.data;
    };
    // Safety: only ever use the demo practice, even if a production key is added by mistake.
    const inst = ((await nex('GET', '/institutions')) || []).find((x: any) => /demo/i.test(x.name || ''));
    const loc = inst && (inst.locations || [])[0];
    if (!loc) return send({ error: 'This NexHealth key has no demo practice.' }, 502);
    const scope = { subdomain: inst.subdomain, location_id: loc.id };

    if (body.action === 'slots') {
      const provs = ((await nex('GET', '/providers', { ...scope, per_page: 20 })) || []).filter((p: any) => !p.inactive).slice(0, 5);
      if (!provs.length) return send({ error: 'The demo practice has no doctors listed.' }, 502);
      const providers = provs.map((p: any) => ({ id: p.id, name: p.name || [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Doctor ' + p.id }));
      const start = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      const groups = await nex('GET', '/available_slots', { subdomain: inst.subdomain, start_date: start, days: 7, 'lids[]': [loc.id], 'pids[]': providers.map((p: any) => p.id), slot_length: 30, overlapping_operatory_slots: false, appointments_per_timeslot: 1 });
      let slots = (groups || []).flatMap((g: any) => (g.slots || []).map((s: any) => ({ time: s.time, end_time: s.end_time || new Date(Date.parse(s.time) + 18e5).toISOString(), provider_id: s.provider_id ?? g.pid, operatory_id: s.operatory_id ?? g.operatory_id ?? null })));
      let sampled = false;
      if (!slots.length) {
        // The demo practice may have no working hours set. Offer clearly labeled sample times instead.
        sampled = true;
        const ops = (await nex('GET', '/operatories', { ...scope, per_page: 5 }).catch(() => [])) || [];
        for (let d = 1; d <= 7; d++) for (const hour of [17, 19, 22]) {
          const t = new Date(Date.now() + d * 864e5); t.setUTCHours(hour, 0, 0, 0);
          if (t.getUTCDay() % 6 === 0) continue;
          providers.forEach((p: any) => slots.push({ time: t.toISOString(), end_time: new Date(t.getTime() + 18e5).toISOString(), provider_id: p.id, operatory_id: ops[0] ? ops[0].id : null }));
        }
      }
      return send({ practice: inst.name || loc.name || 'NexHealth demo practice', providers, slots: slots.slice(0, 400), sampled });
    }

    if (body.action === 'book') {
      const s = body.slot || {}, st = Date.parse(s.time), en = Date.parse(s.end_time), pid = Number(s.provider_id);
      if (!(st > Date.now()) || !(en > st) || !Number.isInteger(pid)) return send({ error: 'Pick a time again.' }, 400);
      const pat = await nex('POST', '/patients', scope, { provider: { provider_id: pid }, patient: SAMPLE, return_existing_if_match: true });
      const appt: any = { patient_id: pat.user.id, provider_id: pid, start_time: new Date(st).toISOString(), end_time: new Date(en).toISOString(), note: 'CollectCare test booking' };
      if (s.operatory_id) appt.operatory_id = Number(s.operatory_id);
      const r = await nex('POST', '/appointments', { ...scope, notify_patient: false }, { appt });
      return send({ id: r.appt.id });
    }

    if (body.action === 'cancel') {
      const id = String(body.id || '');
      if (!/^\d+$/.test(id)) return send({ error: 'Booking not found.' }, 400);
      await nex('PATCH', '/appointments/' + id, { subdomain: inst.subdomain }, { appt: { cancelled: true } });
      return send({ ok: true });
    }
    return send({ error: 'Unknown request.' }, 400);
  } catch (e) {
    const m = String((e as Error).message || '');
    return send({ error: m.startsWith('NexHealth') ? m : 'Something went wrong with the test booking.' }, 502);
  }
});
