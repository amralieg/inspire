// REQ-803 scale walk: home -> start wizard -> Data (catalog of 100 schemas x 50 tables) -> pick the 20 domain schemas -> every later step to Review.
// Each screen has a budget (from the product tests: catalog row settle 15 s, run check 15 s, launch 8 s; else 20 s). Seconds measured per screen.
// args: --launch N (how many real launches from the wizard, default 0)  --catalog inspire_kinds_rc7
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const CAT = a.catalog || 'inspire_kinds_rc7';
const FIRST = Number(a.first || 0); const COUNT = Number(a.count || 20); const LAUNCH = a.launch === true || a.launch === 'true';
const schemaFq = (i) => `${CAT}.c47_walk_scale_s${String(i).padStart(3, '0')}`;
const res = results(out, { walk: 'scale', catalog: CAT });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
let dead = false;
// every /api call: method, path, status, seconds (so a slow screen names the request behind it)
const api = []; const done = new Set(); const started = new Map();
page.on('request', (r) => { if (r.url().includes('/api/')) started.set(r, Date.now()); });
page.on('requestfinished', async (r) => { done.add(r); const t = started.get(r); if (!t) return; const resp = await r.response().catch(() => null); api.push({ at: t, m: r.method(), p: new URL(r.url()).pathname + (r.method() === 'GET' ? '' : ''), status: resp?.status(), s: +((Date.now() - t) / 1000).toFixed(2) }); });
page.on('requestfailed', (r) => { done.add(r); const t = started.get(r); if (t) api.push({ at: t, m: r.method(), p: new URL(r.url()).pathname, status: 'FAILED ' + r.failure()?.errorText, s: +((Date.now() - t) / 1000).toFixed(2) }); });

async function screen(id, budget, fn) {
  const row = { id, budget };
  const m = mark(log); const t0 = Date.now();
  if (dead) { row.rag = 'NOT-RUN'; res.rows.push(row); return; }
  try { Object.assign(row, (await fn()) || {}); } catch (e) { row.error = String(e.message).replace(/\s+/g, ' ').slice(0, 700); }
  row.seconds = +((row.measured ?? (Date.now() - t0)) / 1000).toFixed(2);
  row.wallSeconds = +((Date.now() - t0) / 1000).toFixed(2);
  delete row.measured;
  row.slowApi = api.filter((x) => x.at >= t0 && x.s > 2).map((x) => `${x.m} ${x.p} ${x.status} ${x.s}s`).slice(0, 12);
  row.pendingApi = [...started].filter(([r]) => !done.has(r)).map(([r, t]) => `${r.method()} ${new URL(r.url()).pathname} pending ${((Date.now() - t) / 1000).toFixed(1)}s`).slice(0, 8);
  row.shot = `shots/${id}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  row.body = (await page.locator('body').innerText().catch(() => '')).slice(0, 500);
  Object.assign(row, since(log, m));
  row.rag = row.error ? 'FAIL' : row.seconds > budget ? 'FAIL' : (row.badResponses.length || row.consoleErrors.length || row.pageErrors.length) ? 'AMBER' : 'PASS';
  if (row.error) dead = true;
  console.log(`${row.rag} ${id} ${row.seconds}s/${budget}s bad=${row.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row); res.save();
}
const wiz = () => page.locator('[data-wiz-step]').first();
const next = () => page.getByRole('button', { name: 'Next', exact: true });
const waitReady = (ms = 20000) => page.locator('output[aria-label="Step ready"]', { hasText: 'yes' }).waitFor({ state: 'attached', timeout: ms });
async function dumpControls(id) {
  const c = await page.evaluate(() => [...document.querySelectorAll('button, input, select, textarea, [role=checkbox], [role=tab]')].filter((e) => e.offsetParent !== null)
    .map((e) => `${e.tagName.toLowerCase()}|${e.type || ''}|${(e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 60)}${e.disabled ? '|disabled' : ''}`).slice(0, 80));
  writeFileSync(`${out}/controls_${id}.txt`, c.join('\n'));
}

await screen('S01_HOME', 20, async () => {
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: 'Get Started' }).first().waitFor({ timeout: 20000 });
});
await screen('S02_WIZARD_OPEN', 20, async () => {
  const gs = page.getByRole('button', { name: 'Get Started' }).first();
  if (await gs.isVisible().catch(() => false)) await gs.click();
  await page.locator('[data-start-new]').first().click({ timeout: 90000 });
  await page.locator('[data-wiz-heading]').waitFor({ timeout: 20000 }).catch(async (e) => { await dumpControls('afterclick'); throw e; });
  await page.locator('[data-wiz-step="start"]').waitFor({ timeout: 5000 });
  await dumpControls('start');
});
await screen('S03_START_STEP', 20, async () => {
  const input = page.locator('[data-wiz-step="start"] input[type="text"], [data-wiz-step="start"] input:not([type])').first();
  await input.fill('Scale Walk Co');
  await next().click();
  await page.locator('[data-wiz-step="path"]').waitFor({ timeout: 20000 });
});
await screen('S04_PATH_STEP', 20, async () => {
  await page.locator('[data-wiz-path="discover"]').click();
  await next().click();
  await page.locator('[data-wiz-step="data"]').waitFor({ timeout: 20000 });
  await dumpControls('data0');
});
await screen('S05_DATA_CHOOSE_CATALOG_LIST', 20, async () => {
  await page.getByRole('button', { name: /Let me choose/ }).click();
  await page.locator(`tr[data-grid-row="${CAT}"]`).waitFor({ timeout: 20000 });
});
// Time until the catalog row has no "Checking access" (product promise: settled, never an endless spinner).
let catRow;
await screen('S06_CATALOG_ROW_SETTLED', 15, async () => {
  catRow = page.locator(`tr[data-grid-row="${CAT}"]`);
  const t0 = Date.now();
  await page.waitForFunction((c) => { const r = document.querySelector(`tr[data-grid-row="${c}"]`); return r && !/Checking access/.test(r.innerText); }, CAT, { timeout: 60000 });
  return { measured: Date.now() - t0, rowText: (await catRow.innerText()).replace(/\s+/g, ' ').slice(0, 200) };
});
await screen('S07_EXPAND_CATALOG_SCHEMAS_SETTLED', 15, async () => {
  const t0 = Date.now();
  await page.locator('[data-wiz-step="data"]').getByRole('button', { name: `Expand ${CAT}` }).click();
  await page.locator(`tr[data-grid-row="${schemaFq(0)}"]`).waitFor({ timeout: 60000 });
  const t1 = Date.now() - t0;
  await page.waitForFunction((p) => { const rs = [...document.querySelectorAll(`tr[data-grid-row^="${p}"]`)]; return rs.length >= 100 && rs.every((r) => !/Checking access/.test(r.innerText)); }, `${CAT}.c47_walk_scale_s`, { timeout: 90000 });
  const n = await page.locator(`tr[data-grid-row^="${CAT}.c47_walk_scale_s"]`).count();
  return { measured: Date.now() - t0, firstSchemaRowSeconds: t1 / 1000, schemaRows: n };
});
await screen('S08_PICK_DOMAIN_SCHEMAS', 20, async () => {
  const t0 = Date.now();
  for (let i = FIRST; i < FIRST + COUNT; i++) await page.getByRole('checkbox', { name: schemaFq(i), exact: true }).check();
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Next'); return b && !b.disabled; }, null, { timeout: 120000 });
  return { measured: Date.now() - t0, selection: (await page.locator('[data-wiz-selection]').innerText()).replace(/\s+/g, ' ').slice(0, 200) };
});
const launches = [];
page.on('response', async (r) => { if (r.request().method() === 'POST' && /\/api\/(run$|run\/launch|inspire\/launch)/.test(new URL(r.url()).pathname)) launches.push(`${r.status()} ${new URL(r.url()).pathname} ${(await r.text().catch(() => '')).slice(0, 300)}`); });
const nextOn = (rx) => page.waitForFunction((src) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(src).test(x.innerText.trim())); return b && !b.disabled; }, rx, { timeout: 120000 });
for (const [id, sel] of [['S09_CLASSIFY', 'tree'], ['S10_LINKS', 'links'], ['S11_FILTERS', 'filters'], ['S12_DOMAINS', 'domains'], ['S13_REVIEW', 'review']]) {
  await screen(id, 20, async () => {
    const t0 = Date.now();
    await next().click({ timeout: 120000 });
    await page.locator(`[data-wiz-step="${sel}"]`).waitFor({ timeout: 30000 });
    await nextOn(sel === 'review' ? '^(Start|Next)' : '^Next$'); // the step is done when the button that leaves it unlocks
    await dumpControls(sel);
    return { measured: Date.now() - t0 };
  });
}
if (LAUNCH) await screen('S14_START_RUN', 8, async () => {
  const t0 = Date.now();
  await page.locator('[data-wiz-start]').click({ timeout: 30000 });
  await page.locator('[data-wiz-heading]').waitFor({ state: 'detached', timeout: 120000 });
  return { measured: Date.now() - t0, launches };
});
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
