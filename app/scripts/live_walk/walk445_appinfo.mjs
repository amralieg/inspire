// REQ-1228: GET /api/app on a generated App (WALK_APP = its URL) after a reinstall; writes appinfo.json and one PASS/FAIL line.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const out = args().out; const browser = await launch(); const { page } = await openContext(browser, { viewport: 'desktop' });
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 6000);
const info = await page.evaluate(async () => { const r = await fetch('./api/app', { credentials: 'same-origin' }); const t = await r.text(); return { status: r.status, body: t.slice(0, 3000) }; });
writeFileSync(`${out}/appinfo.json`, JSON.stringify(info, null, 1)); await page.screenshot({ path: `${out}/R1228_app.png` });
const ok = info.status === 200 && /"/.test(info.body); console.log(`${ok ? 'PASS' : 'FAIL'} REQ-1228 GET /api/app http ${info.status}`); await browser.close(); process.exit(ok ? 0 : 1);
