// walk022: Build MVP from Review on the first use case; dump each dialog step (REQ-022).
import { writeFileSync } from 'node:fs';
import { args, APP, launch, openContext, settle, results } from './walklib.mjs';
const a = args(); const out = a.out || process.env.WALK_OUT || '.'; const session = a.session;
const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' }); const page = ctx.page;
const bad = []; page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bad.push(`${r.status()} ${new URL(r.url()).pathname} ${(await r.text().catch(() => '')).slice(0, 300)}`); });
const posts = []; page.on('request', (q) => { if (q.method() !== 'GET' && /mvp|build/i.test(q.url())) posts.push(`${q.method()} ${new URL(q.url()).pathname} ${(q.postData() || '').slice(0, 1500)}`); });
const dlg = page.locator('[role=dialog]'); const meta = {};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.getByRole('button', { name: /Build MVP/ }).first().waitFor({ timeout: 90000 });
writeFileSync(`${out}/review_text.txt`, await page.innerText('body'));
await page.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 3000);
for (let k = 0; k < 12; k++) {
  const t = await dlg.innerText().catch(() => ""); writeFileSync(`${out}/build_step${k}.txt`, t); await page.screenshot({ path: `${out}/build_step${k}.png` });
  const btns = await dlg.getByRole('button').allInnerTexts().catch(() => []); writeFileSync(`${out}/build_step${k}_buttons.txt`, btns.join('\n'));
  const fin = dlg.getByRole('button', { name: /^(Start|Build|Create|Launch)/ }).filter({ hasNotText: /^Next/ });
  const nxt = dlg.getByRole('button', { name: /^Next/ });
  if (await nxt.count()) { for (let w = 0; w < 40 && await nxt.first().isDisabled(); w++) await page.waitForTimeout(3000); await nxt.first().click(); await settle(page, 2500); continue; }
  if (await fin.count()) { meta.final = await fin.first().innerText(); await fin.first().click(); await settle(page, 8000); break; }
  break;
}
writeFileSync(`${out}/after_start.txt`, await page.innerText('body')); await page.screenshot({ path: `${out}/after_start.png` });
writeFileSync(`${out}/posts.txt`, posts.join('\n')); writeFileSync(`${out}/bad.txt`, bad.join('\n')); writeFileSync(`${out}/meta.json`, JSON.stringify({ ...meta, url: page.url() }));
await browser.close(); console.log('BUILD022_DONE');
