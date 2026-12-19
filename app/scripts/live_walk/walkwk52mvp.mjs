// wk52 (REQ-1228, REQ-1457): rebuild an EXISTING generated App in place from the installed build with Alert ticked for a workspace user. Never creates an App.
// Usage: --session ID --good-email ADDR [--vp desktop|laptop]. Clicks (Re)build MVP, steps the wizard to the final button without choosing "Create a new App", starts the build.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
for (const k of ['session', 'good-email']) if (!a[k]) throw new Error(`--${k} required`);
const good = String(a['good-email']);
const out = a.out;
const res = results(out, { walk: 'wk52-mvp', session: a.session });
const meta = { session: a.session };
const FINAL = /All Good, Build it Now/;
const START = /^(Re)?build MVP/i;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const browser = await launch();
const { page, log, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const m = mark(log);
const posts = [];
page.on('response', (r) => { const p = new URL(r.url()).pathname; if (/\/api\/inspire\/implement\/(plan|submit)$/.test(p) && r.request().method() === 'POST') posts.push(`${p.split('/').pop()}:${r.status()}`); });
const row = { id: `wk52mvp_${viewport}`, viewport };
const fails = [];
const dlg = page.locator('[role=dialog]');
const alertsText = async () => (await dlg.locator('[role=alert]').allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  meta.asset = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));
  const btn = page.getByRole('button', { name: START }).first();
  await btn.waitFor({ state: 'visible', timeout: 20000 });
  meta.startLabel = (await btn.innerText()).replace(/\s+/g, ' ');
  await btn.click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  let reached = 'gave-up';
  for (let k = 0; k < 16; k++) {
    if (await dlg.getByRole('button', { name: FINAL }).count()) { reached = 'final'; break; }
    const box = dlg.getByRole('checkbox', { name: /^Alert\b/ }).first();
    if (await box.count() && !(await box.isChecked().catch(() => true))) { await box.check().catch(() => box.click()); await page.waitForTimeout(1000); meta.alertTicked = true; }
    const mail = dlg.getByLabel(/Email recipients/).first();
    if (await mail.count()) { await mail.fill(good); await mail.press('Enter').catch(() => {}); await page.waitForTimeout(500); meta.recipientsSet = true; }
    const nm = dlg.getByLabel('App name').first();
    if (await nm.count()) meta.appNameField = await nm.inputValue().catch(() => '');
    const place = await dlg.locator('[data-app-place]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-app-place')}:${e.querySelector('input')?.checked}`)).catch(() => []);
    if (place.length) meta.place = place;
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
    if (!(await n.count())) { reached = 'no-next'; break; }
    await n.first().click(); await page.waitForTimeout(3000);
  }
  meta.reached = reached; note(`reached ${reached} ${JSON.stringify(meta.place || [])}`);
  await page.screenshot({ path: `${out}/shots/wk52mvp_final.png` });
  if (reached !== 'final') fails.push(`the wizard did not reach the final button (${reached}); alerts ${(await alertsText()).slice(0, 200)}`);
  else if (JSON.stringify(meta.place || []).includes('new:true')) fails.push('the wizard would create a new App, not update the existing one');
  else {
    await dlg.getByRole('button', { name: FINAL }).first().click();
    for (let w = 0; w < 30 && !posts.some((p) => /^submit:2/.test(p)); w++) await page.waitForTimeout(2000);
    if (!posts.some((p) => /^submit:2/.test(p))) fails.push(`the build did not start: ${posts.join(',')}; alerts ${(await alertsText()).slice(0, 200)}`);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${out}/shots/wk52mvp_started.png` });
    meta.started = !fails.length;
  }
} catch (e) { fails.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); await page.screenshot({ path: `${out}/shots/wk52mvp_error.png` }).catch(() => {}); }
Object.assign(row, since(log, m));
row.posts = posts; row.failures = fails; row.rag = !fails.length && !row.badResponses.length ? 'PASS' : 'FAIL';
res.rows.push(row); res.meta = meta; res.save();
note(`${row.rag} posts=${posts.join(',')} fails=${fails.join(' | ')} meta=${JSON.stringify(meta).slice(0, 400)}`);
await browser.close();
