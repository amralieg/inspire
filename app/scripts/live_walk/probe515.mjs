// Read-only probe: served asset names, defaults, finished sessions of the App. Args: --out dir
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const H = { Authorization: `Bearer ${process.env.WALK_TOKEN}` };
const get = async (p) => { const r = await fetch(APP + p, { headers: H }); return { status: r.status, text: await r.text() }; };
const idx = await get('/');
const assets = [...idx.text.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]);
const d = await get('/api/defaults'); let defaults = {}; try { defaults = JSON.parse(d.text); } catch {}
const q = `?inspire_database=${encodeURIComponent(defaults.inspireDatabase||'')}&warehouse_id=${encodeURIComponent(defaults.warehouseId||'')}`;
const s = await get('/api/inspire/sessions' + q);
writeFileSync(`${a.out}/probe.json`, JSON.stringify({ app: APP, idxStatus: idx.status, assets, defaultsStatus: d.status, agentVersion: defaults.agentVersion, canManage: defaults.canManage, sessionsStatus: s.status, inspireDatabase: defaults.inspireDatabase, sessions: s.text.slice(0, 6000) }, null, 1));
console.log('done', assets.join(','), defaults.agentVersion, s.status);
