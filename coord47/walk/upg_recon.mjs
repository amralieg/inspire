// Recon of the App's API with the walk SP token: defaults, me, portfolio, runs, history.
import { writeFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const out = args().out;
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' };
const paths = ['/api/defaults', '/api/me', '/api/inspire/portfolio', '/api/inspire/implement/runs', '/api/inspire/implement/history', '/api/inspire/implement/settings', '/api/warehouses'];
const res = {};
for (const p of paths) {
  try { const r = await fetch(APP + p, { headers: H }); const t = await r.text(); res[p] = { status: r.status, body: t.slice(0, 200000) }; } catch (e) { res[p] = { error: String(e) }; }
}
writeFileSync(`${out}/recon.json`, JSON.stringify(res, null, 1));
console.log(Object.entries(res).map(([k, v]) => `${k} ${v.status}`).join('\n'));
