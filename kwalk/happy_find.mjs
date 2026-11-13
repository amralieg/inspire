import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/rc7_peek' });
const r = await s.page.request.get(`${APP}/api/inspire/sessions`);
const j = await r.json();
const rows = Array.isArray(j) ? j : (j.sessions || j.items || j.data || []);
console.log('KEYS', Object.keys(j).slice(0, 10), 'N', rows.length);
console.log(JSON.stringify(rows.slice(0, 3)).slice(0, 1200));
await s.close();
