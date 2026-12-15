// Read-only recon: GET the given App API paths as the walk SP and write each body (capped) to results.json. Usage: --paths /api/a,/api/b --out DIR
import { args, APP } from './walklib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const a = args();
mkdirSync(a.out, { recursive: true });
const out = {};
let dflt = {};
for (let p of String(a.paths || '/api/inspire/sessions').split(',')) {
  p = p.replace('{DB}', encodeURIComponent(dflt.inspireDatabase || '')).replace('{WH}', encodeURIComponent(dflt.warehouseId || ''));
  const r = await fetch(APP + p, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } });
  const t = await r.text();
  if (p === '/api/defaults') { try { dflt = JSON.parse(t); } catch {} }
  out[p] = { status: r.status, body: t.slice(0, Number(a.cap) || 60000) };
}
writeFileSync(`${a.out}/results.json`, JSON.stringify(out, null, 1));
console.log('recon done', Object.entries(out).map(([k, v]) => `${k}=${v.status}`).join(' '));
