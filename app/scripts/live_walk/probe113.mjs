// c113f4r2 probe: list sessions, their MVP builds and App urls on the installed App (read only).
import { args, results, APP } from './walklib.mjs';
import { currentToken } from './walkToken.mjs';
const a = args();
const res = results(a.out, { walk: 'probe113' });
const get = async (p) => { const r = await fetch(APP + p, { headers: { Authorization: `Bearer ${currentToken()}` } }); const t = await r.text(); return { s: r.status, t }; };
const s = await get('/api/inspire/sessions');
console.log('sessions', s.s, s.t.slice(0, 3000));
const html = await get('/');
console.log('assets', (html.t.match(/assets\/[^"']+\.(js|css)/g) || []).join(' '));
res.rows.push({ id: 'probe', rag: 'PASS', status: s.s });
res.save();
