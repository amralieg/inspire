// Documents part of the journey (C47-P0-06 / T-E2E-03): generate every document kind the Strategy Docs wizard offers, download each, check size + magic bytes.
// Usage: --session <id> [--single-only: skip the overall documents so only one use case has docs made (REQ-512f needs both kinds of row)] [--read-only: no Generate, only list/download/view existing files] [--grant-folder <run's business folder> --app-sp <App SP client id>: give the App CAN MANAGE there first, REQ-620]. Cell 1 desktop/light does the writes; then read-only screens at laptop+phone x light+dark. Own file; journey.mjs untouched.
import { writeFileSync, readFileSync, statSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { grantAppFolder } from './fixture.mjs';
import { downloadRunVerdict, olderRunPick, toRow, DOC_DOWNLOAD_SEL, verdictStrategyDoc } from './wcovVerdicts.mjs';
import { pdfInfo } from './nw7lib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'journey-docs', session });
const meta = { session, files: [], writes: [] };
if (a['grant-folder'] || a['app-sp']) meta.folderGrant = await grantAppFolder({ appSp: a['app-sp'], folder: a['grant-folder'] });
const saveMeta = () => { res.meta = meta; res.save(); };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (page) => page.locator('[role=dialog]');
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const MAGIC = { pdf: [0x25, 0x50, 0x44, 0x46], zip: [0x50, 0x4b] };
const expectMagic = (name) => (/\.pdf$/i.test(name) ? 'pdf' : /\.(pptx|xlsx|docx)$/i.test(name) ? 'zip' : null);

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

async function newCtx(viewport, theme) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => {
    const u = new URL(r.url()); if (u.host !== host) return;
    const req = r.request();
    if (r.status() >= 400) ctx.bodies.push(`${r.status()} ${req.method()} ${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`);
    if (req.method() !== 'GET' && viewport === 'desktop') {
      let post = ''; try { post = (req.postData() || '').slice(0, 200).replace(/"content":"[^"]{40,}/g, '"content":"<..>'); } catch (e) { /* binary */ }
      meta.writes.push(`${r.status()} ${req.method()} ${u.pathname} ${post.slice(0, 420)}`);
    }
  });
  return ctx;
}

async function openOverview(ctx, panel = 'documents') {
  const { page } = ctx;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.getByRole('checkbox', { name: UC_SELECT }), 60000);
  await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
  await page.locator(`[data-overview-panel=${panel}]`).click(); await settle(page, 3000);
  await visible(page.locator('[data-overview-documents]'));
}

// step through the wizard to the final Generate button; ticks the kinds first (page 1)
async function wizard(ctx, kinds, { each = false } = {}) {
  const { page } = ctx;
  await visible(dlg(page));
  meta.offered = meta.offered || {};
  const scope = page.locator(`[data-doc-scope=${each ? 'each' : 'one'}]`);
  if (await scope.count()) await scope.click();
  const offered = await page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => `${x.dataset.docKind}:${x.getAttribute('aria-checked')}`));
  meta.offered[kinds.join('+')] = offered;
  for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
    const b = page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
    const on = (await b.getAttribute('aria-checked')) === 'true';
    if (on !== kinds.includes(k)) await b.click();
  }
  for (let k = 0; k < 14; k++) {
    const fin = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
    if (await fin.count()) return fin.first();
    await dlg(page).getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1500);
  }
  throw new Error('never reached the final Generate button');
}

async function waitDone(ctx, label) {
  const { page } = ctx;
  let last = '';
  for (let k = 0; k < 120; k++) { // 10 min
    const t = await text(page);
    const m = /(\d+) files? ready[^\n]*/.exec(t);
    if (m) { last = m[0]; return last; }
    await page.waitForTimeout(5000);
  }
  throw new Error(`${label}: docs run did not finish in 10 min`);
}

async function generate(ctx, id, title, kinds, trigger, opts) {
  const { page } = ctx;
  await row(ctx, `${id}_wizard`, `${title}: wizard to review page`, async () => { await trigger(); meta[`${id}_btn`] = await (await wizard(ctx, kinds, opts)).innerText(); });
  await row(ctx, `${id}_make`, `${title}: Generate and wait`, async () => {
    await dlg(page).getByRole('button', { name: /Generate \d+ files?/ }).click();
    await page.waitForTimeout(3000);
    const t0 = Date.now(); const r = await waitDone(ctx, id);
    const states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
    meta[`${id}_states`] = states;
    const failed = states.filter((s) => !s.endsWith('=done'));
    return { summary: r, states, rag: failed.length ? 'FAIL' : 'PASS', cause: failed.length ? `product: ${failed.join(', ')}` : undefined, error: failed.length ? `files not saved: ${failed.join(', ')}` : undefined };
  }, { settle: 2000 });
  const gt = dlg(page).getByRole('button', { name: 'Go to Documents' });
  if (await gt.count()) await gt.click(); else await dlg(page).getByRole('button', { name: 'Close' }).first().click().catch(() => {});
  await settle(page, 2000);
}

async function downloadAll(ctx, id) {
  const { page } = ctx;
  await row(ctx, `${id}_list`, 'Documents panel lists the saved files', async () => {
    await openOverview(ctx);
    const files = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    meta.listed = files;
    return { files, rag: files.length ? 'PASS' : 'FAIL', error: files.length ? undefined : 'no file listed in Documents panel' };
  });
  const names = meta.listed || [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    await row(ctx, `${id}_dl${String(i + 1).padStart(2, '0')}`, `Download ${name}`, async () => {
      const loc = page.getByRole('button', { name: `Download ${name}`, exact: true }).first();
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), loc.click()]);
      const p = `${out}/dl_${i}_${name.replace(/[^\w.-]/g, '_')}`;
      await d.saveAs(p);
      const buf = readFileSync(p); const size = buf.length;
      const kind = expectMagic(name); const head = [...buf.subarray(0, 4)].map((x) => x.toString(16).padStart(2, '0')).join('');
      const ok = size > 0 && (!kind || MAGIC[kind].every((b, j) => buf[j] === b));
      const rec = { name, size, head, suggested: d.suggestedFilename(), ok }; meta.files.push(rec);
      if (ok && kind === 'pdf') {
        const names = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || '').replace(/^Select /, '')));
        const sv = verdictStrategyDoc(pdfInfo(buf).text, names);
        if (sv.rag === 'FAIL') return { ...rec, rag: 'FAIL', error: `${name}: ${sv.error}` };
      }
      return { ...rec, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `bad artifact ${name}: size ${size} head ${head}` };
    }, { settle: 500 });
  }
}

async function viewExt(ctx, id) {
  const labels = await ctx.page.locator('[data-doc-file] button[aria-label^="View "]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')));
  const seen = new Set(); let n = 0;
  for (const l of labels) { const e = l.split('.').pop().toLowerCase(); if (seen.has(e)) continue; seen.add(e); await viewOne(ctx, `${id}${String(++n).padStart(2, '0')}`, l); await openOverview(ctx); }
}
async function viewOne(ctx, id, name) {
  const { page } = ctx;
  await row(ctx, `${id}_view`, `View/open ${name || 'first viewable file'}`, async () => {
    const b = name ? page.locator(`[data-doc-file] button[aria-label="${name}"]`).first() : page.locator('[data-doc-file] button[aria-label^="View "]').first();
    await b.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    if (!(await b.count())) return { rag: 'AMBER', note: 'no View button on any file' };
    const label = await b.getAttribute('aria-label'); await b.click(); await settle(page, 4000);
    const t = (await text(page)).slice(0, 300);
    return { viewed: label, sample: t };
  }, { settle: 2000 });
  await page.keyboard.press('Escape').catch(() => {});
}

// ---- cell 1: desktop light, with writes ----
const c1 = await newCtx(a.viewport || 'desktop', 'light'); // --viewport laptop = 1280x800 for the write cell (REQ-466 REQ-503 re-walk)
const { page } = c1;
await row(c1, 'D01_overview', 'Review > Overview > Documents panel (before generating)', async () => {
  await openOverview(c1);
  meta.beforeFiles = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
  meta.overallLabels = await page.locator('[data-overall-doc]').evaluateAll((l) => l.map((x) => x.dataset.overallDoc + ':' + x.querySelector('h4')?.innerText));
});
// overall documents (Excel, PDF, PowerPoint) for all use cases
if (!a['read-only'] && !a['single-only']) await generate(c1, 'D02_overall', 'Overall docs (Excel, PDF, PowerPoint)', ['xlsx', 'pdf', 'pptx'],
  async () => { await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); });
// per use case: one use case, all five kinds (infographic and Word are per use case only)
if (!a['read-only']) await generate(c1, 'D03_single', 'One use case (infographic, Word, PowerPoint, PDF, Excel)', ['infographic', 'docx', 'pptx', 'pdf', 'xlsx'],
  async () => {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    await visible(page.getByRole('checkbox', { name: UC_SELECT }), 60000);
    const rowEl = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: new RegExp(`^Select (?!all$).*${a.uc || '.'}`, 'i') }) }).filter({ has: page.getByRole('button', { name: /^(Update )?Strategy Docs$/ }) }).last();
    await rowEl.getByRole('button', { name: /^(Update )?Strategy Docs$/ }).first().click();
  });
await downloadAll(c1, 'D04');
await row(c1, 'D04_dlrun', 'REQ-1601: Download of an older run asks for that run, not the newest run', async () => {
  const ids = await c1.page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`; const j = await (await fetch(`/api/inspire/sessions?${q}`)).json().catch(() => ({})); return (Array.isArray(j) ? j : j.sessions || []).map((s) => ({ id: String(s.session_id || ''), created: s.create_at || '' })); });
  const pick = olderRunPick(ids); if (!pick.shown) return toRow(pick);
  await c1.page.goto(`${APP}/#/review/${pick.shown}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(c1.page, 4000);
  await visible(c1.page.getByRole('checkbox', { name: UC_SELECT }), 60000);
  await c1.page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(c1.page, 2000);
  await c1.page.locator('[data-overview-panel=documents]').click(); await settle(c1.page, 3000);
  const loc = c1.page.locator(DOC_DOWNLOAD_SEL).first();
  if (!(await loc.count())) return { rag: 'AMBER', detail: `the older run ${pick.shown} has no file to download` };
  const urls = []; const onReq = (r) => { if (/download|file|doc/i.test(new URL(r.url()).pathname)) urls.push(r.url()); }; c1.page.on('request', onReq);
  const [d] = await Promise.all([c1.page.waitForEvent('download', { timeout: 90000 }), loc.click()]); urls.push(d.url()); c1.page.off('request', onReq);
  return toRow(downloadRunVerdict({ shown: pick.shown, newest: pick.newest, urls, names: [d.suggestedFilename()] }));
}, { settle: 500 });
await viewExt(c1, 'D05');
await c1.context.close();

// ---- read-only screens ----
for (const [viewport, theme] of [['laptop', 'light'], ['laptop', 'dark'], ['phone', 'light'], ['phone', 'dark']]) {
  const ctx = await newCtx(viewport, theme);
  await row(ctx, 'M01_docs', 'Documents view (read only)', async () => { await openOverview(ctx); });
  await viewExt(ctx, 'M02');
  await ctx.context.close();
}
writeFileSync(`${out}/writes.txt`, meta.writes.join('\n'));
saveMeta();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
