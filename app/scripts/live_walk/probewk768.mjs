// wk768 probe: served asset names and the setup-wizard flags of /api/defaults (keys that mention wizard, setup or skip). Args: --out dir
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}` };
const get = async (p) => { const r = await fetch(APP + p, { headers: H }); return { status: r.status, text: await r.text() }; };
const idx = await get('/');
const assets = [...idx.text.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]);
const d = await get('/api/defaults'); let defaults = {}; try { defaults = JSON.parse(d.text); } catch {}
const flags = Object.fromEntries(Object.entries(defaults).filter(([k]) => /wizard|setup|skip/i.test(k)));
const out = { idxStatus: idx.status, assets, defaultsStatus: d.status, agentVersion: defaults.agentVersion, flags, keys: Object.keys(defaults) };
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out));
console.log('PROBE ' + JSON.stringify(out));
