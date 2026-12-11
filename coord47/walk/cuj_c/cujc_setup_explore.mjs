// Setup helper: open the Build MVP wizard on row --row of our session, dump every step (text, controls, shot). Never presses Build.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const row = Number(a.row || 1) - 1;
const res = results(out, { walk: 'cujc_setup_explore', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page } = ctx;
page.on('requestfinished', async (rq) => { if (rq.url().includes('/implement/')) { const t = rq.timing(); console.log(`REQ ${rq.url().split('/api/inspire/')[1].slice(0, 60)} ${Math.round(t.responseEnd)}ms`); } });
page.on('response', async (r) => { if (r.url().includes('/implement/preflight') && r.request().method() !== 'OPTIONS') console.log(`PREFLIGHT ${r.status()} ${(await r.text().catch(() => '')).slice(0, 2500)}`); });
const dump = async (name) => {
  writeFileSync(`${out}/${name}.txt`, await (page.locator('[role=dialog]').count().then((c) => c ? page.locator('[role=dialog]').last().innerText() : page.locator('body').innerText())));
  writeFileSync(`${out}/${name}_controls.txt`, (await page.evaluate(() => [...(document.querySelector('[role=dialog]') || document).querySelectorAll('button, a, input, textarea, select, [role=tab], [role=checkbox], [role=radio]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${e.getAttribute('aria-label') || ''}|${(e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 80)}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name + '=' + x.value).join(',')}`))).join('\n'));
  await page.screenshot({ path: `${out}/shots/${name}.png` });
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.locator('[data-use-case-row]').first().waitFor({ timeout: 90000 }); const r = page.locator('[data-use-case-row]').nth(row);
writeFileSync(`${out}/row.txt`, await r.innerText());
await r.getByRole('button', { name: /(Re)?Build MVP/ }).click(); for (let k = 0; k < 6; k++) {
  await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 180000 }).catch(() => {});
  const t = page.locator('[data-wizard-load-error] button'); if (!(await t.count())) break;
  console.log(`LOAD STALLED try ${k}`); await t.click(); await page.waitForTimeout(2000);
}
await settle(page, 4000);
writeFileSync(`${out}/url.txt`, page.url());
if (a.adv) { await page.getByText('Advanced MVP build settings').first().click(); await page.waitForTimeout(1500); }
for (let i = 0; i < 12; i++) {
  for (let k = 0; k < 60; k++) { const n = page.getByRole('button', { name: /^(Next|Back to summary)/ }); if (!(await n.count()) || !(await n.first().isDisabled())) break; await page.waitForTimeout(3000); }
  await dump(`step${i}`);
  const next = page.getByRole('button', { name: /^(Next|Back to summary)/ });
  if (!(await next.count()) || await next.first().isDisabled()) break;
  await next.first().click(); await settle(page, 3500);
}
res.rows.push({ id: 'S20_explore', rag: 'PASS', ...ctx.log }); res.save();
await browser.close();
