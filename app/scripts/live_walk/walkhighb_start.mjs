// walkhighB phase start: submit one MVP build (rebuild of a built use case into a new scratch App) through the App's own implement API.
// Usage: --session ID --uc N01-U01 --db catalog.schema --wh WAREHOUSE --app-name NAME [--result-table c.s.t] [--dry]
import { args } from './walklib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const a = args();
const APP = process.env.WALK_APP.replace(/\/$/, ''); const TOKEN = process.env.WALK_TOKEN;
const out = a.out || '.'; mkdirSync(out, { recursive: true });
const scrub = (s) => String(s).split(TOKEN).join('***');
async function call(method, path, body) {
  const r = await fetch(APP + path, { method, redirect: 'manual', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text: scrub(text).slice(0, 600) };
}
const q = `session_id=${a.session}&use_case_id=${a.uc}&inspire_database=${encodeURIComponent(a.db)}&warehouse_id=${a.wh}`;
const ctx = await call('GET', `/api/inspire/implement/context?${q}`);
console.log('context', ctx.status, ctx.json ? Object.keys(ctx.json).join(',') : ctx.text);
if (!ctx.json || !ctx.json.latest) { console.log('NOLATEST', ctx.text); process.exit(2); }
const spec = JSON.parse(JSON.stringify(ctx.json.latest.spec_json));
spec.outputs.app = true; spec.outputs.app_name = a['app-name']; spec.outputs.app_backend = 'delta';
spec.outputs.app_options = { ...(spec.outputs.app_options || {}), decisions: true, experience: 'ui' };
if (a['result-table']) spec.config.result_table = a['result-table'];
spec.use_case_id = a.uc;
writeFileSync(`${out}/spec.json`, JSON.stringify(spec, null, 1));
const body = { spec, inspire_database: a.db, warehouse_id: a.wh };
const plan = await call('POST', `/api/inspire/implement/plan?${q}`, body);
console.log('plan', plan.status, plan.text);
if (a.dry || plan.status >= 400) process.exit(plan.status >= 400 ? 3 : 0);
const sub = await call('POST', `/api/inspire/implement/submit?${q}`, body);
console.log('submit', sub.status, sub.text);
