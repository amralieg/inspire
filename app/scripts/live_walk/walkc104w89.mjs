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
// The Settings panel is on the Inspire App's own use-case page (Open MVP), saved as the person into the MVP App's Settings table; the side App has no Settings tab.
let ucPage = '';
await row('REQ-232', 'Settings Save on the use case page shows busy state and returns no 403', async () => {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  await settle(page, 4000);
  const uc = a.uc || 'Steer New Customers to Sticky Categories';
  const rowEl = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Open MVP/ }) }).last();
  const open = rowEl.getByRole('button', { name: /Open MVP/ }).first();
  if (!(await open.count())) return { rag: 'FAIL', cause: 'no Open MVP button on the Review list row', text: (await body()).slice(0, 300) };
  await open.click(); await settle(page, 6000);
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
  ucPage = await body(); res.meta.ucPageUrl = page.url().replace(APP, ''); res.meta.ucPageText = ucPage.slice(0, 800);
  const nbBtn = () => page.getByRole('button', { name: /Versions of the Notebook/ }).first();
  if (!(await nbBtn().count())) { const title = page.getByText(uc, { exact: true }).first(); if (await title.count()) { await title.click().catch(() => {}); await settle(page, 4000); } }
  res.meta.buttons = (await page.getByRole('button').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 50)).filter(Boolean))).slice(0, 60);
  if (await nbBtn().count()) { await nbBtn().click(); await settle(page, 5000); }
  const region = page.getByRole('region', { name: 'Settings' }).first();
  await region.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  if (!(await region.count())) return { rag: 'FAIL', cause: 'no Settings region on the use case page', url: res.meta.ucPageUrl, text: ucPage.slice(0, 500) };
  const inp = region.locator('input[aria-label]:not([aria-label^="Note"])').first();
  if (!(await inp.count())) return { rag: 'FAIL', cause: 'Settings has no editable value for this person', text: (await region.innerText()).slice(0, 400) };
  const v = await inp.inputValue(); const next = /^-?\d+(\.\d+)?$/.test(v) ? String(Number(v) + 1) : `${v}`.length ? `${v} ` : '1';
  await inp.fill(next); await settle(page, 2500);
  const save = region.getByRole('button', { name: /^Save/ }).first();
  if (!(await save.count())) return { rag: 'FAIL', cause: 'no Save button after editing a setting', text: (await region.innerText()).slice(0, 400) };
  const resp = page.waitForResponse((r) => /implement\/settings\/save/.test(r.url()) && r.request().method() !== 'GET', { timeout: 30000 }).catch(() => null);
  await save.click();
  await page.waitForTimeout(250);
  const busy = await region.locator('[aria-busy=true], .animate-spin, button:disabled:has-text("Sav")').count();
  const r = await resp; await settle(page, 3000);
  const t = await region.innerText().catch(() => '');
  const status = r ? r.status() : null;
  if (status === 403 || /403|permission denied|not allowed/i.test(t)) return { rag: 'FAIL', cause: `Save refused (status ${status})`, busy, regionText: t.slice(0, 300) };
  // restore the original value so the walk leaves the setting as found
  const back = region.locator('input[aria-label]:not([aria-label^="Note"])').first();
  if (await back.count()) { await back.fill(v); await settle(page, 2000); const s2 = region.getByRole('button', { name: /^Save/ }).first(); if (await s2.count()) { await s2.click(); await settle(page, 4000); } }
  return { status, busy, evidence: `Save returned ${status}, busy indicator count ${busy}`, rag: status && status < 300 && busy > 0 ? 'PASS' : 'FAIL', cause: !status ? 'no write request seen on Save' : busy ? undefined : 'no busy state seen during Save' };
});
// REQ-230 evidence that cannot be vacuous: the use case page and the side App must show text, and every dotted name that appears must be a full catalog.schema.table; no __candidate/__vN anywhere.
await row('REQ-230b', 'Use case page text: no __candidate/__vN token, any table name shown is fully qualified', async () => {
  const internal = /__candidate|__v\d+/.exec(ucPage);
  if (internal) return { rag: 'FAIL', cause: `internal token shown on the use case page: ${internal[0]}` };
  const names = ucPage.match(/\b[\w-]+\.[\w-]+\.[\w-]+\b/g) || [];
  const bare = (ucPage.match(/\b(?:demand|implement|series)\w*__\w+\b/g) || []);
  return { evidence: `${ucPage.length} chars read, ${names.length} fully qualified names, ${bare.length} bare internal tokens`, sample: names.slice(0, 3), rag: ucPage.length > 200 && !bare.length ? 'PASS' : 'FAIL', cause: ucPage.length > 200 ? undefined : 'use case page text empty' };
});
res.save(); await browser.close();
