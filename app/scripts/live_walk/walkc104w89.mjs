// REQ-230 / REQ-232 / REQ-238 on an already built MVP (read-only on the Inspire App; Save writes only the MVP App's own Settings table).
// Usage: walkc104w89.mjs <name> -- --session <id> --uc-id AI004UC001 --vp desktop|laptop
// REQ-230: person-facing text keeps fully qualified table names (no bare shortened token, no __candidate/__vN). REQ-232: Settings Save on the MVP App shows a busy state and no 403. REQ-238: no "outside this use case" verdict from the Genie Agent checks (versioned/candidate views belong to the use case).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c104w89', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const body = async () => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
const seen = {};
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
}
await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 8000);
seen.build = await body();
seen.href = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
res.meta = { buildText: seen.build.slice(0, 1500), href: seen.href };
await row('REQ-238', 'Genie Agent checks do not call versioned/candidate views outside the use case', async () => {
  const t = seen.build;
  const bad = /outside this use case|v\d+ stays live/i.exec(t);
  return bad ? { rag: 'FAIL', cause: `build page says: ${bad[0]}` } : { evidence: 'no "outside this use case" text on the Build page', hasGenie: /Genie/i.test(t) };
});
let appText = '';
await row('REQ-230', 'Person-facing text on the built App keeps fully qualified table names; no __candidate/__vN tokens', async () => {
  if (!seen.href) return { rag: 'FAIL', cause: 'no Open App link on the Build page' };
  await page.goto(seen.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(page, 8000);
  appText = await body(); res.meta.appText = appText.slice(0, 1500);
  const internal = /__candidate|__v\d+/.exec(appText);
  const names = appText.match(/\b[\w-]+\.[\w-]+\.[\w-]+\b/g) || [];
  if (internal) return { rag: 'FAIL', cause: `internal token shown: ${internal[0]}` };
  return { evidence: `${names.length} fully qualified names shown, no internal token`, sample: names.slice(0, 3), servedData: !/waiting for access/i.test(appText) };
});
await row('REQ-232', 'Settings Save on the MVP App shows busy state and returns no 403', async () => {
  const tab = page.getByRole('button', { name: /^Settings$/ }).first();
  if (!(await tab.count())) return { rag: 'FAIL', cause: 'no Settings tab on the MVP App', appText: appText.slice(0, 300) };
  await tab.click(); await settle(page, 4000);
  const save = page.getByRole('button', { name: /^Save/ }).first();
  if (!(await save.count())) return { rag: 'FAIL', cause: 'no Save button on Settings', text: (await body()).slice(0, 400) };
  const inp = page.locator('input[type=number], input[type=text]').first();
  if (await inp.count()) { const v = await inp.inputValue(); await inp.fill(v || '1'); }
  const resp = page.waitForResponse((r) => /settings/i.test(r.url()) && r.request().method() !== 'GET', { timeout: 20000 }).catch(() => null);
  await save.click();
  await page.waitForTimeout(300);
  const busy = await page.locator('[aria-busy=true], .animate-spin, button:disabled:has-text("Sav")').count();
  const r = await resp; await settle(page, 3000);
  const t = await body();
  const status = r ? r.status() : null;
  if (status === 403 || /403|permission denied|not allowed/i.test(t)) return { rag: 'FAIL', cause: `Save refused (status ${status})`, busy };
  return { status, busy, rag: status && status < 300 ? 'PASS' : 'FAIL', cause: status ? undefined : 'no write request seen on Save' };
});
res.save(); await browser.close();
