// hw16 probe: the asset files the App serves (hash check against the build) and the sessions and use cases it already holds.
import { mkdirSync, writeFileSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const a = args();
const TOKEN = process.env.WALK_TOKEN || '';
async function api(path) {
  const r = await fetch(APP + path, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text: json ? '' : text.slice(0, 20000) };
}
const out = { app: APP };
const home = await api('/');
out.homeStatus = home.status;
out.servedAssets = [...new Set((home.text.match(/assets\/[A-Za-z0-9_.-]+\.(?:js|css)/g) || []))];
const s = await api('/api/inspire/sessions');
out.sessionsStatus = s.status;
out.sessions = s.json;
mkdirSync(a.out, { recursive: true }); writeFileSync(`${a.out}/results.json`, JSON.stringify(out, null, 1).slice(0, 200000));
console.log(out.homeStatus, out.servedAssets.join(' '), s.status);
