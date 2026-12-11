// Explore: Home -> run list -> session -> use case -> Build MVP wizard. Dumps controls per stage. Read-only; Cancel at the end.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'refusal-explore', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page } = ctx;
const dump = async (name) => {
  await settle(page, 2500);
  await page.screenshot({ path: `${out}/shots/${name}.png` }).catch(() => {});
  const t = await page.locator('body').innerText();
  const c = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab], [data-wiz-step]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 70)}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name).join(',')}|${(e.getAttribute('href') || '').slice(0, 60)}`).join('\n'));
  writeFileSync(`${out}/${name}.txt`, `URL ${page.url()}\n${t.slice(0, 3000)}\n---CONTROLS\n${c}`);
  console.log(`dumped ${name} ${page.url().replace(APP, '')}`);
};
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await dump('e1_home');
await page.getByRole('button', { name: 'Get Started' }).first().click(); await dump('e2_start');
// find the session card/link
const link = page.locator(`a[href*="${session}"]`).first();
console.log('session links', await page.locator(`a[href*="${session}"]`).count());
if (await link.count()) { await link.click(); await dump('e3_session'); }
else { await page.goto(`${APP}/#/review/${session}`); await dump('e3_session_direct'); }
const uc = page.locator('[data-use-case-row], [data-uc-row], tr, li').filter({ hasText: /Build MVP|AI\d+/ }).first();
await dump('e4_after');
const bm = page.getByRole('button', { name: /Build MVP/ }).first();
console.log('buildmvp buttons', await page.getByRole('button', { name: /Build MVP/ }).count());
if (await bm.count()) { await bm.click(); await dump('e5_wizard'); }
await browser.close(); res.save();
