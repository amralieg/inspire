// REQ-099 live walk on a built MVP App: a Save shows "Saving…" (aria-busy, data-saving) while its write is open.
// Usage: --vp desktop|laptop [--page <pageId>]. WALK_APP is the MVP App URL. Writes are held 4 s by a route so the busy state can be read.
// Rows: S01 Settings Change then Save shows Saving…; N01..N03 record whether PlanVersions, ReviewSection and ScenariosMode exist in this MVP (the route falls back to the dashboard when the page has no such mode).
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk099' });
const APP = (process.env.WALK_APP || '').replace(/\/$/, '');
const browser = await launch();
const { page, log, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const meta = {}; res.meta = meta;
let held = 0;
await page.route('**/*', async (route) => {
  const r = route.request();
  if (r.method() !== 'GET' && new URL(r.url()).host === new URL(APP).host && /\/api\//.test(r.url())) { held++; await new Promise((f) => setTimeout(f, 4000)); }
  await route.continue();
});
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); console.log(`${r.rag} ${id} ${viewport} ${r.error || r.cause || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
const pid = a.page || (await page.evaluate(() => location.hash)).replace(/^#\//, '').split('/')[0];
meta.page = pid;
meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
await row('S01_money_save_saving', 'Settings, Measurement: change the money rule, press Save the money rule, the button reads Saving… while the write is open', async () => {
  await page.goto(`${APP}/#/${pid}/settings`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  meta.moneyRule = await page.locator('[data-money-rule]').count();
  if (!meta.moneyRule) return { rag: 'BLOCKED', cause: 'no [data-money-rule] section on Settings of this MVP (getSettings sent no money block)' };
  const kinds = page.locator('[data-money-rule-kind]');
  const other = (await kinds.nth(0).isChecked()) ? kinds.nth(1) : kinds.nth(0);
  await other.check();
  const save = page.locator('[data-money-save]');
  const before = held;
  await save.click();
  await page.waitForFunction(() => /Saving/.test(document.querySelector('[data-money-save]')?.innerText || ''), null, { timeout: 3500 });
  meta.busyText = (await save.innerText()).trim(); meta.busyDisabled = await save.isDisabled();
  await page.screenshot({ path: `${a.out}/shots/S01_busy_${viewport}.png` }).catch(() => {});
  await page.waitForFunction(() => /Save the money rule/.test(document.querySelector('[data-money-save]')?.innerText || ''), null, { timeout: 30000 });
  meta.writesHeld = held - before;
  if (!meta.busyDisabled || meta.writesHeld < 1) return { rag: 'FAIL', cause: `busy "${meta.busyText}" disabled=${meta.busyDisabled} writesHeld=${meta.writesHeld}` };
});
for (const [id, mode, what] of [['N01_plan_versions', 'plan', 'PlanVersions'], ['N02_review_section', 'forecast', 'ReviewSection'], ['N03_scenarios_mode', 'scenarios', 'ScenariosMode']]) {
  await row(id, `${what} exists in this MVP`, async () => {
    await page.goto(`${APP}/#/${pid}/${mode}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    const at = await page.evaluate(() => location.hash);
    const there = at.endsWith(`/${mode}`);
    meta[id] = at;
    return there ? { rag: 'PASS' } : { rag: 'BLOCKED', cause: `${what} not offered: ${mode} falls back to ${at}` };
  });
}
res.save(); await browser.close(); console.log('WALK099_DONE');
