// REQ-620 walk (c84 walk620c): select ALL use cases on Review, open "Strategy Docs for N", and check the four kinds Amr asked for.
// Product design (docOptions.js kindsForLayout, GenerateDocsPages.jsx "Documents for"): Overall = Excel, PDF catalog, PowerPoint; "Each use case" adds the infographic.
// The c72 walkS run stayed on the default Overall scope and so never saw the infographic; this walk picks the scope on purpose.
// Usage: --session <id of a run with >= 2 use cases> [--each-generate: also generate every file of the Each scope (4 kinds x N use cases)]
//   [--grant-folder <the run's business folder> --app-sp <App service principal client id>: give the App CAN MANAGE there first (REQ-620, walk620j)]
// Rows per viewport (desktop 1440x900, laptop 1280x800): R01 select all, R02 Overall scope kinds, R03 Each scope kinds + planned file names, R04 generate Overall and list, R05 (opt-in) generate Each. --no-generate skips R04/R05 (dialog rows R01-R03 only).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { grantAppFolder, DOCS_BUTTON, OVERALL_NAMES, DOCS_WAIT_MS } from './fixture.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk620', session });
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

async function waitDone(page, label, ms = DOCS_WAIT_MS) {
  for (let t = 0; t < ms; t += 5000) {
    const m = /(\d+) files? ready[^\n]*/.exec(await text(page)); if (m) return m[0];
    await page.waitForTimeout(5000);
  }
  throw new Error(`${label}: docs run did not finish in ${ms / 1000}s`);
}
async function generate(ctx, id, title, scope, kinds, expectNames) {
  const { page } = ctx;
  return row(ctx, id, title, async () => {
    const saveErrors = [];
    page.on('response', async (r) => { if (/\/api\/inspire\/docs\/save/.test(r.url()) && r.status() >= 400) { const b = await r.text().catch(() => ''); const q = (() => { try { const j = JSON.parse(r.request().postData() || '{}'); return `folder=${j.folder} name=${j.name}`; } catch { return ''; } })(); saveErrors.push(`${r.status()} ${b.slice(0, 200)} ${q}`); } });
    const sel = await selectAllAndOpen(ctx);
    if (scope === 'each') await click(ctx, page.locator('[data-doc-scope=each]'), 'Documents for: Each use case');
    await setKinds(ctx, kinds);
    const fin = await toFinal(ctx); const label = (await fin.innerText()).trim();
    await click(ctx, fin, `click "${label}"`);
    await page.waitForTimeout(3000);
    const summary = await waitDone(page, id);
    const states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
    const bad = states.filter((s) => !s.endsWith('=done'));
    const names = states.map((s) => s.split('=')[0]);
    const missing = expectNames.filter((re) => !names.some((n) => re.test(n)));
    meta[id] = { n: sel.n, label, summary, files: names.length, sample: names.slice(0, 6) };
    const problems = [...bad.map((s) => `not saved: ${s}`), ...missing.map((re) => `no file matching ${re}`)];
    const want = kinds.filter((k) => k !== 'xlsx').length * sel.n + (kinds.includes('xlsx') ? 1 : 0);
    if (scope === 'each' && names.length !== want) problems.push(`expected ${want} files, got ${names.length}`);
    if (saveErrors.length) problems.push(`save refused: ${saveErrors.join(' | ')}`);
    await dlg(page).getByRole('button', { name: /^(Close|Go to Documents)/ }).first().click().catch(() => {});
    return { summary, files: names.length, rag: problems.length ? 'FAIL' : 'PASS', error: problems.length ? problems.join('; ') : undefined };
  });
}

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  await row(ctx, 'REQ-620_R01', 'Review: tick Select all, the button says Strategy Docs (or Update Strategy Docs) for N', async () => {
    const sel = await selectAllAndOpen(ctx); meta.selected = sel;
    const ok = sel.n >= 2;
    return { label: sel.label, selected: sel.n, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `only ${sel.n} use cases selected` };
  });
  await row(ctx, 'REQ-620_R02', 'Wizard, Overall scope: PowerPoint, PDF catalog and Excel are offered', async () => {
    await closeDialog(page); await selectAllAndOpen(ctx);
    const scope = await page.locator('[data-doc-scope]').evaluateAll((l) => l.map((x) => `${x.dataset.docScope}:${x.getAttribute('aria-checked')}`));
    const k = await kindsOf(page);
    return { scope, kinds: k, rag: same(k, ['pdf', 'pptx', 'xlsx']) && scope.length === 2 ? 'PASS' : 'FAIL', error: same(k, ['pdf', 'pptx', 'xlsx']) && scope.length === 2 ? undefined : `Overall offered ${k.join(',')} scope ${scope.join(',')}` };
  });
  await row(ctx, 'REQ-620_R03', 'Wizard, Each use case scope: infographic, PowerPoint, PDF catalog, Excel offered; planned names carry infograph and catalog', async () => {
    await click(ctx, page.locator('[data-doc-scope=each]'), 'Documents for: Each use case');
    await page.waitForTimeout(800);
    const k = await kindsOf(page);
    await setKinds(ctx, ['infographic', 'pptx', 'pdf', 'xlsx']);
    const fin = await toFinal(ctx); const label = (await fin.innerText()).trim();
    const body = await dlg(page).innerText();
    const n = meta.selected.n; const want = n * 3 + 1; // planFiles: infographic, PowerPoint and PDF are one per use case; Excel is ONE file for the whole selection
    const m = /Generate (\d+) files?/.exec(label);
    const problems = [];
    if (!['docx', 'infographic', 'pdf', 'pptx', 'xlsx'].every((x) => k.includes(x) || x === 'docx')) problems.push(`Each offered ${k.join(',')}`);
    if (!m || Number(m[1]) !== want) problems.push(`final button "${label}", expected ${want} files (${n} use cases x 3 per-use-case kinds + 1 Excel)`);
    if (!/infograph/i.test(body)) problems.push('review page lists no infograph file');
    if (!/catalog/i.test(body)) problems.push('review page lists no catalog file');
    meta.eachPlan = { label, kinds: k, listsInfograph: /infograph/i.test(body), listsCatalog: /catalog/i.test(body) };
    return { kinds: k, label, rag: problems.length ? 'FAIL' : 'PASS', error: problems.length ? problems.join('; ') : undefined };
  });
  await closeDialog(page);
  if (!a['no-generate']) await generate(ctx, 'REQ-620_R04', 'Select all, Overall: generate PowerPoint, PDF catalog and Excel', 'one', ['pptx', 'pdf', 'xlsx'], OVERALL_NAMES);
  if (a['each-generate'] && !a['no-generate']) await generate(ctx, 'REQ-620_R05', 'Select all, Each use case: generate infographic, PowerPoint, PDF catalog and Excel', 'each', ['infographic', 'pptx', 'pdf', 'xlsx'], [/infograph/i, /catalog/i, /\.pptx$/, /\.xlsx$/]);
  await ctx.context.close();
}
writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
