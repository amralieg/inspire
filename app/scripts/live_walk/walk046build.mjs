// REQ-046 live walk: a Vibe rebuild publishes the parts of the ask it met and lists each ask it could not meet (no whole-build hold).
// Usage (through submit_walk.py): walk046build.mjs c130b5 -- --session ID --database cat.schema --warehouse ID --uc <use case id of that session, e.g. AI036UC001> [--max-min 60]
// Steps: V1 first build -> built; V2 vibe rebuild with one met ask and one ask no App can meet -> status is built (not vibe_not_met), the met part is on the new version, the unmet ask is listed.
import { writeFileSync } from 'node:fs';
import { args, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const TOKEN = process.env.WALK_TOKEN || '';
const MAX_MS = (Number(a['max-min']) || 60) * 60000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json, text: text.slice(0, 300) };
}
const until = async (what, fn) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > MAX_MS) throw new Error(`timed out waiting for ${what}`); await sleep(15000); } };
if (!a.uc) { console.log('FAIL V_error --uc is required: use case ids are AI<nnn>UC<nnn> per session, never a fixed id'); process.exit(2); }
const uc = a.uc;
const dbq = () => q({ session_id: a.session, inspire_database: a.database, warehouse_id: a.warehouse, use_case_id: uc });
const appName = `walk046-${Date.now().toString(36)}`;
const specOf = (vibes) => ({ use_case_id: uc, use_case_name: 'REQ-046 walk', vibes, config: { warehouse_id: a.warehouse }, outputs: { app: true, app_name: appName, app_access: 'sp', dashboard: false, genie_space: false } });
const submit = (vibes) => api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec: specOf(vibes) });
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); return { st: String(r.json.status || r.json.state || (r.json.latest || {}).status || ''), ver: Number(r.json.spec_version || (r.json.latest || {}).spec_version || 0), body: r.json }; };
const built = (st) => st === 'ready' || st === 'ready_with_warnings';
const waitDone = (what, minVer) => until(what, async () => { const s = await statusOf(); if (s.st === 'failed') throw new Error(`${what} failed: ${JSON.stringify(s.body).slice(0, 300)}`); return (built(s.st) || s.st === 'vibe_not_met') && s.ver >= minVer ? s : null; });
const MET = 'Add a Risk score column to the page';
const UNMET = 'Also make the page print itself on a physical A0 paper poster by itself';
const rows = [];
const row = (id, failures, detail) => { rows.push({ id, rag: failures.length ? 'FAIL' : 'PASS', failures, detail }); console.log(`${failures.length ? 'FAIL' : 'PASS'} ${id} ${failures.join(' | ')} ${detail}`); };
try {
  const r1 = await submit('Show the top accounts by risk');
  if (!r1.ok) throw new Error(`first submit ${r1.status} ${r1.text}`);
  const s1 = await waitDone('first build', 1);
  row('V1_first_build', built(s1.st) ? [] : [`status ${s1.st}`], `version ${s1.ver} ${s1.st}`);
  const r2 = await submit(`${MET}. ${UNMET}`);
  if (!r2.ok) throw new Error(`vibe submit ${r2.status} ${r2.text}`);
  const s2 = await waitDone('vibe rebuild', s1.ver + 1);
  const text = JSON.stringify(s2.body);
  const f = [];
  if (s2.st === 'vibe_not_met') f.push('the whole build was held (vibe_not_met), nothing published');
  if (!built(s2.st) && s2.st !== 'vibe_not_met') f.push(`status ${s2.st}`);
  if (!/published with \d+ unmet ask/i.test(text)) f.push('no "published with N unmet ask" message in the status');
  if (!/A0|poster/i.test(text)) f.push('the unmet ask is not listed');
  if (s2.ver <= s1.ver) f.push(`version did not advance (${s1.ver} -> ${s2.ver})`);
  row('V2_vibe_with_one_unmet_ask', f, `version ${s2.ver} ${s2.st}; ${(text.match(/published with[^"]{0,200}/i) || [''])[0]}`);
  writeFileSync(`${out}/status_after_vibe.json`, text.slice(0, 20000));
} catch (e) { row('V_error', [String(e.message).slice(0, 300)], ''); }
// D-33: remove what the walk built.
try { await api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec: { ...specOf('x'), uninstall: true } }); await until('uninstall', async () => { const s = await statusOf(); return /uninstalled/i.test(s.st) || s.st === 'failed' ? s : null; }); } catch (e) { console.log('cleanup:', e.message); }
const res = results(out, { walk: 'walk046', session: a.session });
for (const r of rows) res.rows.push(r);
res.save();
process.exit(rows.every((r) => r.rag === 'PASS') ? 0 : 1);
