// List sessions (id, status, use case count) of the App as the walk SP, so a review walk can pick a finished one.
// The route requires inspire_database and warehouse_id (400 without them, by design), so both come from /api/defaults.
const H = { Authorization: 'Bearer ' + process.env.WALK_TOKEN };
const d = await (await fetch(process.env.WALK_APP + '/api/defaults', { headers: H })).json();
const q = `?inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&all=1`;
const r = await fetch(process.env.WALK_APP + '/api/inspire/sessions' + q, { headers: H });
const t = await r.text();
console.log('SESSIONS status', r.status);
try { const j = JSON.parse(t); const l = Array.isArray(j) ? j : (j.sessions || []); for (const s of l.slice(0, 15)) console.log('S', JSON.stringify(Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'object')))); } catch { console.log(t.slice(0, 300)); }
