// REQ-616 R03 (fix616e): restore every archived run on #/runs so the scratch data is as the walks found it (Show archived on, Restore each).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'walk616_restore', viewport: 'desktop' });
const browser = await launch(); const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
await page.getByLabel(/show archived/i).check().catch(() => {}); await settle(page, 2500);
let n = 0;
for (let i = 0; i < 12; i++) { const b = page.getByRole('button', { name: /^restore$/i }).filter({ visible: true }); if (!(await b.count())) break; await b.first().click().catch(() => {}); n++; await settle(page, 2500); }
res.rows.push({ id: 'RESTORE', restored: n }); res.save(); console.log('restored', n); await browser.close();
