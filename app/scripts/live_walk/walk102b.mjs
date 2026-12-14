// walk102b probe: served build, then per viewport the Review list, each use case's value dialog (Data page) and the Build MVP wizard, dumping text and shots.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'walk102b', session }); const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (p) => p.locator('body').innerText();
const dump = async (p, name) => { writeFileSync(`${out}/${name}.txt`, (await text(p).catch(() => '')).slice(0, 6000) + '\n--- buttons\n' + (await p.evaluate(() => [...document.querySelectorAll('button,[role=tab],a')].map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 50)).filter(Boolean).join(' | ')).catch(() => ''))); };
const ctx0 = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const api = await ctx0.page.request.get(`${APP}/api/defaults`).then((r) => r.text()).catch((e) => String(e));
writeFileSync(`${out}/defaults.json`, api.slice(0, 3000));
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
  const m0 = mark(log);
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const titles = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, ''))).catch(() => []);
  note(`${vp} use cases: ${titles.length}`); writeFileSync(`${out}/titles_${vp}.json`, JSON.stringify(titles));
  await page.screenshot({ path: `${out}/shots/P00_list_${vp}.png` }); await dump(page, `P00_list_${vp}`);
  const uts = titles.filter((t) => t !== 'all').slice(0, a.n ? +a.n : 6);
  for (let i = 0; i < uts.length; i++) {
    const t = uts[i];
    try {
      await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      const r = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${t}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
      const b = r.getByRole('button', { name: /Calculate value|Edit value/ }).first();
      await b.click(); await page.locator('[role=dialog]').first().waitFor({ timeout: 20000 }); await settle(page, 4000);
      await page.screenshot({ path: `${out}/shots/P${i + 1}_value_${vp}.png` }); await dump(page, `P${i + 1}_value_${vp}_${t.replace(/\W+/g, '_').slice(0, 30)}`);
      await page.keyboard.press('Escape').catch(() => {});
    } catch (e) { note(`${vp} uc ${i} ${e.message.split('\n')[0]}`); await page.keyboard.press('Escape').catch(() => {}); await dump(page, `P${i + 1}_err_${vp}`); }
  }
  writeFileSync(`${out}/log_${vp}.json`, JSON.stringify(since(log, m0)));
}
res.save(); await browser.close(); process.exit(0);
