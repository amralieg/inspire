// REQ-571 walk (q571sr2, derived from walk620): select ALL use cases on Review, open "Generate docs for N", and check the four kinds Amr asked for.
// Product design (docOptions.js kindsForLayout, GenerateDocsPages.jsx "Documents for"): Overall = Excel, PDF catalog, PowerPoint; "Each use case" adds the infographic.
// The c72 walkS run stayed on the default Overall scope and so never saw the infographic; this walk picks the scope on purpose.
// Usage: --session <id of a run with >= 2 use cases> [--each-generate: also generate every file of the Each scope (4 kinds x N use cases)]
//   [--grant-folder <the run's business folder> --app-sp <App service principal client id>: give the App CAN MANAGE there first (REQ-620, walk620j)]
// Rows per viewport (desktop 1440x900, laptop 1280x800): R01 select all, R02 Overall scope kinds, R03 Each scope kinds + planned file names, R04 generate Overall and list, R05 (opt-in) generate Each.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { grantAppFolder, DOCS_BUTTON, OVERALL_NAMES, DOCS_WAIT_MS } from './fixture.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk571', session });
const meta = {};
if (a['grant-folder'] || a['app-sp']) meta.folderGrant = await grantAppFolder({ appSp: a['app-sp'], folder: a['grant-folder'] });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (page) => page.locator('[role=dialog]');
const text = (page) => page.locator('body').innerText();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log);
  const r = { id, title, viewport, theme, clicks: [] }; const t0 = Date.now();
  ctx.clicks = r.clicks;
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} ${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const click = async (ctx, loc, what) => { await loc.first().click(); ctx.clicks.push(what); };
const offered = (page) => page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => ({ k: x.dataset.docKind, on: x.getAttribute('aria-checked') })));
const kindsOf = async (page) => (await offered(page)).map((o) => o.k).sort();
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

async function openReview(page) {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
}
async function selectAllAndOpen(ctx) {
  const { page } = ctx;
  await openReview(page);
  const all = page.getByRole('checkbox', { name: 'Select all', exact: true }).first();
  if ((await all.isChecked().catch(() => false)) === false) await click(ctx, all, 'tick Select all');
  const btn = page.getByRole('button', { name: DOCS_BUTTON }).first();
  await btn.waitFor({ state: 'visible', timeout: 15000 });
  const label = (await btn.innerText()).trim(); const n = Number((/\d+/.exec(label) || [0])[0]);
  await click(ctx, btn, `click "${label}"`);
  await dlg(page).first().waitFor({ state: 'visible', timeout: 20000 });
  return { label, n };
}
// Walk Next until the final "Generate N files" button; returns its label.
async function toFinal(ctx) {
  const { page } = ctx;
  for (let k = 0; k < 14; k++) {
    const fin = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
    if (await fin.count()) return fin.first();
    await click(ctx, dlg(page).getByRole('button', { name: /^Next/ }), 'Next'); await page.waitForTimeout(1500);
  }
  throw new Error('never reached the final Generate button');
}
async function setKinds(ctx, want) {
  for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
    const b = ctx.page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
    const on = (await b.getAttribute('aria-checked')) === 'true';
    if (on !== want.includes(k)) await click(ctx, b, `${on ? 'untick' : 'tick'} ${k}`);
  }
}
async function closeDialog(page) { await page.keyboard.press('Escape').catch(() => {}); await settle(page, 800); if (await dlg(page).count()) await dlg(page).getByRole('button', { name: /^(Close|Cancel)/ }).first().click().catch(() => {}); await settle(page, 800); }


const sig = (page) => page.locator('[data-doc-infographic-thumb]').evaluateAll((l) => l.map((x) => x.getAttribute('src') || '').map((s) => s.length + ':' + s.slice(-40)));
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  let before = [];
  await row(ctx, 'REQ-571_R01', 'Doc dialog, Each use case, infographic layout step: Landscape and Portrait options (Landscape preselected) and a style gallery with thumbnails', async () => {
    await selectAllAndOpen(ctx);
    await click(ctx, page.locator('[data-doc-scope=each]'), 'Documents for: Each use case');
    await setKinds(ctx, ['infographic']);
    for (let k = 0; k < 8 && !(await page.locator('[data-docs-infographic-options]').count()); k++) { await click(ctx, dlg(page).getByRole('button', { name: /^Next/ }), 'Next'); await page.waitForTimeout(1200); }
    const ori = await page.locator('[data-doc-orientation]').evaluateAll((l) => l.map((x) => `${x.dataset.docOrientation}:${x.getAttribute('aria-checked')}`));
    const styles = await page.locator('[data-doc-infographic-style]').count();
    const thumbs = await page.locator('[data-doc-infographic-thumb]').count();
    before = await sig(page); meta[`${viewport}_ori`] = ori; meta[`${viewport}_styles`] = styles; meta[`${viewport}_thumbs`] = thumbs;
    const problems = [];
    if (!ori.includes('landscape:true') || !ori.includes('portrait:false')) problems.push(`orientation options ${ori.join(',')}`);
    if (styles < 13) problems.push(`style cards ${styles}, expected 12 concepts plus Let the AI choose`);
    if (thumbs < 12) problems.push(`style example thumbnails ${thumbs}, expected 12`);
    return { orientation: ori, styles, thumbs, rag: problems.length ? 'FAIL' : 'PASS', error: problems.length ? problems.join('; ') : undefined };
  });
  await row(ctx, 'REQ-571_R02', 'Click Portrait: it becomes selected and the style example thumbnails are redrawn for portrait; click a style: it is selected', async () => {
    await click(ctx, page.locator('[data-doc-orientation=portrait]'), 'click Portrait');
    await page.waitForTimeout(1200);
    const ori = await page.locator('[data-doc-orientation]').evaluateAll((l) => l.map((x) => `${x.dataset.docOrientation}:${x.getAttribute('aria-checked')}`));
    const after = await sig(page);
    const first = page.locator('[data-doc-infographic-style]:not([data-doc-infographic-style=""])').first();
    await click(ctx, first, 'click the first style example');
    const picked = await first.getAttribute('aria-checked');
    const problems = [];
    if (!ori.includes('portrait:true') || !ori.includes('landscape:false')) problems.push(`orientation after click ${ori.join(',')}`);
    if (JSON.stringify(after) === JSON.stringify(before)) problems.push('thumbnails identical in portrait and landscape');
    if (picked !== 'true') problems.push('clicked style not selected');
    return { orientation: ori, thumbsChanged: JSON.stringify(after) !== JSON.stringify(before), rag: problems.length ? 'FAIL' : 'PASS', error: problems.length ? problems.join('; ') : undefined };
  });
  await row(ctx, 'REQ-571_R03', 'Review step lists the infographic files for each use case', async () => {
    const fin = await toFinal(ctx); const label = (await fin.innerText()).trim();
    const body = await dlg(page).innerText();
    const ok = /infograph/i.test(body);
    return { label, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'review page lists no infograph file' };
  });
  await closeDialog(page);
  await ctx.context.close();
}
writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
