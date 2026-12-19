// REQ-525 walk (T-DOC-THEME, T-DOC-BG): the Generate documents wizard offers a Light/Dark theme in the Style step, the review page names it, and a documents run keeps going in the background (a bar shows it while the dialog is hidden, on another page) until the files are ready.
// Usage: --session <id of a run with >= 1 use case> [--grant-folder <run's business folder> --app-sp <App SP client id>]
// Rows per viewport (desktop 1440x900, laptop 1280x800): T-DOC-THEME click Dark -> radio checked, review page says "Theme: Dark"; T-DOC-BG generate a PDF in Dark, hide the dialog, go to Home, the bar [data-docs-bg] shows, then the run ends with the file saved.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { grantAppFolder, DOCS_BUTTON, DOCS_WAIT_MS } from './fixture.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk525', session });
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
  await row(ctx, 'T-DOC-THEME', 'Style step offers Light and Dark; clicking Dark selects it and the review page says Theme: Dark', async () => {
    await openDialog(ctx);
    await setKinds(ctx, ['pdf']);
    if (!(await nextUntil(ctx, '[data-doc-theme]'))) throw new Error('no Theme choice ([data-doc-theme]) in the wizard');
    const ids = await page.locator('[data-doc-theme]').evaluateAll((l) => l.map((x) => x.dataset.docTheme));
    const before = await page.locator('[data-doc-theme=light]').getAttribute('aria-checked');
    await click(ctx, page.locator('[data-doc-theme=dark]'), 'pick theme dark');
    const on = await page.locator('[data-doc-theme=dark]').getAttribute('aria-checked');
    const off = await page.locator('[data-doc-theme=light]').getAttribute('aria-checked');
    let review = '';
    if (await nextUntil(ctx, '[data-doc-review-theme]')) review = (await page.locator('[data-doc-review-theme]').innerText()).trim();
    const problems = [];
    if (!(ids.includes('light') && ids.includes('dark'))) problems.push(`themes offered: ${ids.join(',')}`);
    if (before !== 'true') problems.push('Light is not the default');
    if (on !== 'true' || off !== 'false') problems.push(`after click dark=${on} light=${off}`);
    if (review !== 'Theme: Dark') problems.push(`review page says "${review}"`);
    return { themes: ids, review, rag: problems.length ? 'FAIL' : 'PASS', error: problems.join('; ') || undefined };
  });
  await row(ctx, 'T-DOC-BG', 'A documents run in Dark continues in the background: bar on another page, then the file is saved', async () => {
    await close(page); await openDialog(ctx);
    await setKinds(ctx, ['pdf']);
    if (await nextUntil(ctx, '[data-doc-theme]')) await click(ctx, page.locator('[data-doc-theme=dark]'), 'pick theme dark');
    let fin = null;
    for (let k = 0; k < 14 && !fin; k++) {
      const f = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
      if (await f.count()) fin = f.first(); else { await click(ctx, dlg(page).getByRole('button', { name: /^Next/ }), 'Next'); await page.waitForTimeout(1200); }
    }
    if (!fin) throw new Error('never reached the final Generate button');
    await click(ctx, fin, `click "${(await fin.innerText()).trim()}"`);
    await page.waitForTimeout(2000);
    await close(page); ctx.clicks.push('hide the dialog (Escape)');
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); ctx.clicks.push('go to Home');
    let bar = false; let barText = '';
    for (let t = 0; t < 20000 && !bar; t += 1000) { bar = (await page.locator('[data-docs-bg]').count()) > 0; if (!bar) await page.waitForTimeout(1000); }
    if (bar) barText = (await page.locator('[data-docs-bg]').first().innerText().catch(() => '')).trim().replace(/\s+/g, ' ');
    await page.screenshot({ path: `${out}/shots/T-DOC-BG-bar_${viewport}_light.png` }).catch(() => {});
    const problems = [];
    if (!bar) problems.push('no background bar [data-docs-bg] on Home while the run is active');
    let summary = '';
    const open = page.locator('[data-docs-bg]').getByRole('button', { name: /open/i });
    if (await open.count()) { await click(ctx, open, 'Open on the bar'); }
    for (let t = 0; t < DOCS_WAIT_MS; t += 5000) { const m = /(\d+) files? ready[^\n]*/.exec(await text(page)); if (m) { summary = m[0]; break; } await page.waitForTimeout(5000); }
    const states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`)).catch(() => []);
    if (!summary) problems.push('run never finished');
    if (!states.some((s) => /\.pdf=done$/i.test(s))) problems.push(`no saved pdf: ${states.join(',')}`);
    return { bar, barText, summary, files: states, rag: problems.length ? 'FAIL' : 'PASS', error: problems.join('; ') || undefined };
  });
  await ctx.context?.close().catch(() => {});
}
await browser.close();
