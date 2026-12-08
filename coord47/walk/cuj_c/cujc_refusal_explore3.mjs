// Explore 3: uc N to step 4, open "Change checks and plan" and "Change failure emails", dump. Cancel (close) only.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const i = Number(a.uc || 4);
const res = results(out, { walk: 'refusal-explore3', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page } = ctx;
const caps = [];
page.on('response', async (r) => { const u = new URL(r.url()); if (/api\/inspire\/implement\//.test(u.pathname)) caps.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search.replace(/token=[^&]*/g, '')}\nREQ ${(r.request().postData() || '').slice(0, 600)}\nRES ${(await r.text().catch(() => '')).slice(0, 5000)}\n`); });
const dump = async (name) => {
  await settle(page, 2000);
  await page.screenshot({ path: `${out}/shots/${name}.png` }).catch(() => {});
  const d = page.locator('[role=dialog]').last();
  const t = await d.innerText().catch(() => '(no dialog)');
  const c = await d.evaluate((root) => [...root.querySelectorAll('button, a, input, textarea, summary')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 70)}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name).join(',')}`).join('\n')).catch(() => '');
  writeFileSync(`${out}/${name}.txt`, `${t.slice(0, 6000)}\n---CONTROLS\n${c}`);
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
await page.getByRole('button', { name: 'Build MVP', exact: true }).nth(i).click();
await page.getByText('Loading the use case').waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
try {
await page.getByRole('dialog').getByRole('button', { name: /^Next/ }).first().waitFor({ timeout: 60000 });
for (let s = 2; s <= 4; s++) { const n = page.getByRole('dialog').getByRole('button', { name: /^(Next|Continue)/ }).first(); await n.click(); await settle(page, 3000); }
await page.getByText(/Counting the rows/).waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
await dump('x1_s4');
await page.getByRole('button', { name: 'Change checks and plan' }).click(); await dump('x2_checks');
await page.keyboard.press('Escape'); await settle(page, 1000);
const fe = page.getByRole('button', { name: 'Change failure emails' });
if (await fe.count()) { await fe.click(); await dump('x3_email'); }
writeFileSync(`${out}/net.txt`, caps.join('\n'));
} catch (e) { console.log('ERR ' + e.message.split('\n')[0]); await dump('x9_err'); }
writeFileSync(`${out}/net.txt`, caps.join('\n'));
await browser.close(); res.save();
