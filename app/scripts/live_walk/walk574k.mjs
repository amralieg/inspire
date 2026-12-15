// Documents part of the journey (C47-P0-06 / T-E2E-03): generate every document kind the Generate documents wizard offers, download each, check size + magic bytes.
// Usage: --session <id> [--read-only: no Generate, only list/download/view existing files]. Cell 1 desktop/light does the writes; then read-only screens at laptop+phone x light+dark. Own file; journey.mjs untouched.
import { writeFileSync, readFileSync, statSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'journey-docs', session });
const meta = { session, files: [], writes: [] };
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
  await visible(page.getByRole('checkbox', { name: /^Select / }), 60000);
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


// REQ-574 infographic rows (walk574k): the Infographic panel (SVG, all use cases and one) and View of the saved infographic PDF, at desktop 1440x900 and laptop 1280x800.
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await newCtx(viewport, 'light');
  const { page } = ctx; const v = viewport === 'desktop' ? '1440x900' : '1280x800';
  await row(ctx, `I01_panel`, `Infographic panel is visible above the documents (${v})`, async () => {
    await openOverview(ctx); await visible(page.locator('[data-overview-infographic]'));
    const t = await page.locator('[data-overview-infographic]').innerText();
    const box = await page.locator('[data-overview-infographic]').boundingBox();
    return { panelText: t.slice(0, 200), box, rag: /SVG/.test(t) && box.x + box.width <= (viewport === 'desktop' ? 1440 : 1280) ? 'PASS' : 'FAIL' };
  });
  for (const [id, sel, pick] of [['I02_all', '[data-infographic=all]', false], ['I03_one', '[data-infographic=one]', true]]) {
    await row(ctx, id, `Download the infographic ${pick ? 'of one use case' : 'of all use cases'} as SVG (${v})`, async () => {
      await openOverview(ctx);
      if (pick) await page.locator('[data-infographic-pick]').selectOption({ index: 1 });
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.locator(sel).click()]);
      const p = `${out}/${id}_${viewport}.svg`; await d.saveAs(p);
      const t = readFileSync(p, 'utf8'); const n = (re) => (t.match(re) || []).length;
      const rec = { name: d.suggestedFilename(), size: t.length, svgTag: /<svg[\s>]/.test(t), paths: n(/<path/g), shapes: n(/<(rect|circle|polygon|ellipse|line)\b/g), texts: n(/<text/g) };
      return { ...rec, rag: rec.svgTag && rec.paths + rec.shapes >= 8 && rec.texts >= 4 ? 'PASS' : 'FAIL', error: rec.svgTag ? undefined : 'not an svg' };
    }, { settle: 500 });
  }
  await row(ctx, 'I04_viewpdf', `View the saved infographic PDF in the Documents panel (${v})`, async () => {
    await openOverview(ctx);
    const name = (await page.locator('[data-doc-file] button[aria-label^="View "]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')))).find((l) => /infograph/i.test(l));
    if (!name) return { error: 'no View button for the infographic file' };
    const b = page.locator(`[data-doc-file] button[aria-label="${name}"]`).first(); await b.click(); await settle(page, 5000);
    return { viewed: name, sample: (await text(page)).slice(0, 300), dialog: await dlg(page).count() };
  }, { settle: 2000 });
  await ctx.context.close();
}
saveMeta(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
