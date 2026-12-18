// REQ-526 walk (T-DOC-02..04): the Generate documents wizard offers document styles and infographic styles, and a chosen style produces the PDF brief and the PowerPoint deck.
// Usage: --session <id of a run with >= 2 use cases> [--grant-folder <run's business folder> --app-sp <App SP client id>]
// Rows per viewport (desktop 1440x900, laptop 1280x800): R01 Style page lists the designs and a click selects one (review page repeats it), R02 infographic style choices, R03 generate PDF + PowerPoint in the chosen style and both save.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { grantAppFolder, DOCS_BUTTON, DOCS_WAIT_MS } from './fixture.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk526', session });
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
async function openDialog(ctx) {
  const { page } = ctx;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
  const all = page.getByRole('checkbox', { name: 'Select all', exact: true }).first();
  if ((await all.isChecked().catch(() => false)) === false) await click(ctx, all, 'tick Select all');
  const btn = page.getByRole('button', { name: DOCS_BUTTON }).first();
  await btn.waitFor({ state: 'visible', timeout: 15000 });
  await click(ctx, btn, `click "${(await btn.innerText()).trim()}"`);
  await dlg(page).first().waitFor({ state: 'visible', timeout: 20000 });
}
async function nextUntil(ctx, sel) {
  const { page } = ctx;
  for (let k = 0; k < 14; k++) {
    if (await page.locator(sel).count()) return true;
    const next = dlg(page).getByRole('button', { name: /^Next/ });
    if (!(await next.count())) return false;
    await click(ctx, next, 'Next'); await page.waitForTimeout(1200);
  }
  return false;
}
async function setKinds(ctx, want) {
  for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
    const b = ctx.page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
    const on = (await b.getAttribute('aria-checked')) === 'true';
    if (on !== want.includes(k)) await click(ctx, b, `${on ? 'untick' : 'tick'} ${k}`);
  }
}
const close = async (page) => { await page.keyboard.press('Escape').catch(() => {}); await settle(page, 800); };

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  await row(ctx, 'T-DOC-02', 'Wizard Style page lists the document designs; clicking one selects it and the review page names it', async () => {
    await openDialog(ctx);
    await setKinds(ctx, ['pptx', 'pdf']);
    if (!(await nextUntil(ctx, '[data-doc-style]'))) throw new Error('no Style page (no [data-doc-style]) in the wizard');
    const ids = await page.locator('[data-doc-style]').evaluateAll((l) => l.map((x) => x.dataset.docStyle));
    const pick = ids.find((i) => i === 'executive') || ids[1] || ids[0];
    await click(ctx, page.locator(`[data-doc-style=${pick}]`), `pick style ${pick}`);
    const on = await page.locator(`[data-doc-style=${pick}]`).getAttribute('aria-checked');
    meta.pickedStyle = pick; meta.styles = ids;
    let review = '';
    if (await nextUntil(ctx, '[data-doc-review-style]')) review = (await page.locator('[data-doc-review-style]').innerText()).trim();
    const problems = [];
    if (ids.length < 4) problems.push(`only ${ids.length} styles offered: ${ids.join(',')}`);
    if (on !== 'true') problems.push(`style ${pick} not selected after click`);
    if (!/^Style:/.test(review)) problems.push(`review page shows no Style line (${review})`);
    return { styles: ids, picked: pick, review, rag: problems.length ? 'FAIL' : 'PASS', error: problems.join('; ') || undefined };
  });
  await row(ctx, 'T-DOC-03', 'Wizard infographic layout step offers the infographic styles and a click selects one', async () => {
    await close(page); await openDialog(ctx);
    await click(ctx, page.locator('[data-doc-scope=each]'), 'Documents for: Each use case');
    await setKinds(ctx, ['infographic']);
    if (!(await nextUntil(ctx, '[data-doc-infographic-style]'))) throw new Error('no infographic style choice ([data-doc-infographic-style]) in the wizard');
    const ids = await page.locator('[data-doc-infographic-style]').evaluateAll((l) => l.map((x) => x.dataset.docInfographicStyle));
    const real = ids.filter(Boolean);
    const pick = real[0];
    if (pick) await click(ctx, page.locator(`[data-doc-infographic-style=${pick}]`), `pick infographic style ${pick}`);
    const on = pick ? await page.locator(`[data-doc-infographic-style=${pick}]`).getAttribute('aria-checked') : null;
    const thumbs = await page.locator('[data-doc-infographic-style] img').count();
    const problems = [];
    if (real.length < 2) problems.push(`only ${real.length} infographic styles (plus default): ${ids.join(',')}`);
    if (pick && on !== 'true') problems.push(`infographic style ${pick} not selected after click`);
    if (!thumbs) problems.push('infographic style cards show no preview image');
    return { infographicStyles: ids, picked: pick, thumbs, rag: problems.length ? 'FAIL' : 'PASS', error: problems.join('; ') || undefined };
  });
  await row(ctx, 'T-DOC-04', 'Generate the PDF brief and the PowerPoint deck in the chosen style: both files save', async () => {
    await close(page); await openDialog(ctx);
    let saveFolder = '';
    page.on('request', (rq) => { if (rq.method() === 'POST' && rq.url().includes('/api/inspire/docs/save')) { try { saveFolder = JSON.parse(rq.postData() || '{}').folder || saveFolder; } catch { /* body is not JSON */ } } });
    await setKinds(ctx, ['pptx', 'pdf']);
    if (await nextUntil(ctx, '[data-doc-style]') && meta.pickedStyle) await click(ctx, page.locator(`[data-doc-style=${meta.pickedStyle}]`), `pick style ${meta.pickedStyle}`);
    let fin = null;
    for (let k = 0; k < 14 && !fin; k++) {
      const f = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
      if (await f.count()) fin = f.first(); else { await click(ctx, dlg(page).getByRole('button', { name: /^Next/ }), 'Next'); await page.waitForTimeout(1200); }
    }
    if (!fin) throw new Error('never reached the final Generate button');
    const label = (await fin.innerText()).trim();
    await click(ctx, fin, `click "${label}"`);
    await page.waitForTimeout(3000);
    let summary = '';
    for (let t = 0; t < DOCS_WAIT_MS; t += 5000) { const m = /(\d+) files? ready[^\n]*/.exec(await text(page)); if (m) { summary = m[0]; break; } await page.waitForTimeout(5000); }
    if (!summary) throw new Error(`docs run did not finish in ${DOCS_WAIT_MS / 1000}s`);
    const states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
    const bad = states.filter((s) => !s.endsWith('=done'));
    const names = states.map((s) => s.split('=')[0]);
    const problems = bad.map((s) => `not saved: ${s}`);
    if (!names.some((n) => /\.pptx$/i.test(n))) problems.push('no .pptx file');
    if (!names.some((n) => /\.pdf$/i.test(n))) problems.push('no .pdf file');
    return { label, summary, files: names, saveFolder, rag: problems.length ? 'FAIL' : 'PASS', error: problems.join('; ') || undefined };
  });
  await ctx.context?.close().catch(() => {});
}
await browser.close();
