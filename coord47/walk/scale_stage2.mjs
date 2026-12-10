// REQ-803: is the 18 s schema list the App's 100 parallel effective-permissions reads (one per schema) being throttled by the workspace?
import { writeFileSync } from 'node:fs';
import { args } from './walklib.mjs';
const a = args(); const H = 'https://adb-3642885996758754.14.azuredatabricks.net'; const T = process.env.WALK_TOKEN; const CAT = 'inspire_kinds_rc7';
const H1 = { Authorization: `Bearer ${T}` }; const rows = [];
const P = encodeURIComponent('7332c15d-aa7c-4a22-b18f-86b3d7e1f16f');
async function burst(id, n, size) {
  const t0 = Date.now(); const st = {}; let maxMs = 0; const names = Array.from({ length: n }, (_, i) => `${CAT}.c47_walk_scale_s${String(i).padStart(3, '0')}`);
  for (let i = 0; i < n; i += size) await Promise.all(names.slice(i, i + size).map(async (nm) => { const s = Date.now(); const r = await fetch(`${H}/api/2.1/unity-catalog/effective-permissions/schema/${encodeURIComponent(nm)}?principal=${P}`, { headers: H1 }); await r.text(); st[r.status] = (st[r.status] || 0) + 1; maxMs = Math.max(maxMs, Date.now() - s); }));
  const row = { id, seconds: +((Date.now() - t0) / 1000).toFixed(2), statuses: st, slowestCallSeconds: maxMs / 1000 }; rows.push(row); console.log(JSON.stringify(row)); writeFileSync(`${a.out}/stage2.json`, JSON.stringify(rows, null, 1));
}
await burst('effperm_100_all_parallel', 100, 100);
await burst('effperm_100_16_parallel', 100, 16);
await burst('effperm_100_all_parallel_again', 100, 100);
