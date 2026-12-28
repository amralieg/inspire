// REQ-460 probe (read only): print the route ids of the review rows for --uc and whether their build page offers the Uninstall button. Never clicks Build, Uninstall or Rebuild.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe460', session: a.session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
const links = await page.locator('a[href*="/build/"], a[href*="/review/"]').evaluateAll((l) => l.map((e) => `${e.getAttribute('href')} | ${e.innerText.replace(/\s+/g, ' ').slice(0, 60)}`));
const rows = await page.locator('input[type=checkbox][aria-label^="Select "]').evaluateAll((l) => l.map((e) => { let r = e; for (let i = 0; i < 4 && r.parentElement; i++) r = r.parentElement; return `${e.getAttribute('aria-label')} :: ${[...r.querySelectorAll('button')].map((b) => b.innerText.trim()).join(' / ')} :: ${r.id || ''} ${[...r.attributes].map((x) => x.name + '=' + x.value).join(' ').slice(0, 120)}`; }));
res.meta = { links, rows };
console.log(JSON.stringify(res.meta, null, 1));
res.save(); await browser.close();
