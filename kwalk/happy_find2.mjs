import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/rc7_peek' });
const r = await s.page.request.get(`${APP}/api/inspire/sessions`);
console.log(r.status(), (await r.text()).slice(0, 800));
const v = await s.page.request.get(`${APP}/api/inspire/value/runs`);
console.log('VALUE', v.status(), (await v.text()).slice(0, 600));
await s.close();
