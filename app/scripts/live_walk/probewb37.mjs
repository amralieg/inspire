// wb37r4 probe: print the full request and refusal body of every 4xx on the Review page and the Build MVP click (the row line keeps only 300 characters).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probewb37', session: a.session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop' });
const seen = [];
page.on('response', async (r) => {
  if (r.status() < 400 || new URL(r.url()).host !== new URL(APP).host) return;
  seen.push({ status: r.status(), url: r.url().replace(APP, ''), req: String(r.request().postData() || '').slice(0, 600), body: (await r.text().catch(() => '')).slice(0, 4000) });
});
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 6000);
const btn = page.getByRole('button', { name: /^(Build|Rebuild) MVP/ });
if (await btn.count()) { await btn.first().click().catch(() => {}); await settle(page, 6000); }
res.rows.push({ id: 'probe', seen, modal: (await page.locator('[role=dialog]:visible').last().innerText().catch(() => '')).slice(0, 1500) });
res.save();
await browser.close();
