// List sessions (id, status, use case count) of the App as the walk SP, so a review walk can pick a finished one.
const r = await fetch(process.env.WALK_APP + '/api/inspire/sessions', { headers: { Authorization: 'Bearer ' + process.env.WALK_TOKEN } });
const t = await r.text();
console.log('SESSIONS status', r.status);
try { const j = JSON.parse(t); const l = Array.isArray(j) ? j : (j.sessions || []); for (const s of l.slice(0, 15)) console.log('S', JSON.stringify(Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'object')))); } catch { console.log(t.slice(0, 300)); }
