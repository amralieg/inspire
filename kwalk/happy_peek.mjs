import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/rc7_peek' });
const r = await s.page.request.get(`${APP}/api/run/120868813221014`);
const txt = await r.text();
console.log(r.status(), txt.slice(0, 2500));
await s.close();
