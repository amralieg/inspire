// REQ-585 items 2-7 and 10: API checks for what has no wizard surface. Usage: --out DIR
import { writeFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const a = args(); const TOKEN = process.env.WALK_TOKEN || '';
const get = async (p) => { const r = await fetch(`${APP}${p}`, { headers: { Authorization: `Bearer ${TOKEN}` } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } return { status: r.status, json: j, text: j ? '' : t.slice(0, 200) }; };
const flat = (o, p = '', acc = {}) => { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, `${p}${k}.`, acc); else acc[`${p}${k}`] = v; } return acc; };
const out = { checks: [] };
const d = await get('/api/defaults');
const f = flat(d.json || {});
const flags = Object.fromEntries(Object.entries(f).filter(([k]) => /u[234]|flag|feature|label|reference|dev_|exclude|time_budget/i.test(k)));
out.checks.push({ item: 10, name: 'GET /api/defaults flags', status: d.status, flags });
for (const p of ['/api/sessions', '/api/runs', '/api/version']) { const r = await get(p); out.checks.push({ path: p, status: r.status, keys: r.json ? Object.keys(r.json).slice(0, 15) : r.text }); }
writeFileSync(`${a.out}/probe585.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out).slice(0, 1500));
