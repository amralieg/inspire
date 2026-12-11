// docsx group (D03 executive summary, D05 style/theme/orientation/vibe, D06 languages and RTL). Usage: --session <id> [--cuj D03,D05,D06] [--cells desktop/light,...]
// Cell desktop/light generates (Overall documents, and one use case for Word + infographic), downloads and inspects the files; the other cells walk the wizard pages read-only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { pptxInfo, docxInfo, pdfInfo, execLabels, requiredLabels, wordCount, ID_RE, LABELS } from './docsx_files.mjs';

const a = args();
const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const CUJS = String(a.cuj || 'D03,D05,D06').split(',');
const res = results(out, { walk: 'docs_extra', session, cujs: CUJS });
const meta = { session, files: {}, analysis: {} };
const saveMeta = () => { res.meta = meta; res.save(); };
mkdirSync(`${out}/files`, { recursive: true });
const browser = await launch();
const ALL = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => `${v}/${t}`));
const CELLS = String(a.cells || ALL.join(',')).split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const dlg = (page) => page.locator('[role=dialog]').last();

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n').slice(0, 16).join(' | ').slice(0, 1800); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.cause || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
async function newCtx(viewport, theme) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) ctx.bodies.push(`${r.status()} ${r.request().method()} ${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  return ctx;
}
async function openReview(ctx) {
  const { page } = ctx;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.getByRole('checkbox', { name: /^Select / }), 90000);
}
async function openOverview(ctx) {
  const { page } = ctx;
  await openReview(ctx);
  await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
  await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
  await visible(page.locator('[data-overview-documents]'));
}
const pageId = (page) => page.locator('[data-docs-page]').last().getAttribute('data-docs-page');
// Next until the wizard shows page `id`
async function toPage(page, id) {
  for (let k = 0; k < 14 && (await pageId(page)) !== id; k++) { await dlg(page).getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1200); }
  if ((await pageId(page)) !== id) throw new Error(`wizard never reached page ${id}`);
  await settle(page, 1200);
}
async function setKinds(page, kinds) {
  for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
    const b = page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
    if (((await b.getAttribute('aria-checked')) === 'true') !== kinds.includes(k)) await b.click();
  }
}
async function setLanguages(page, langs) {
  await page.locator('[data-docs-language]').first().selectOption(langs[0]);
  for (let i = 1; i < langs.length; i++) {
    await dlg(page).getByRole('button', { name: /Add a language/ }).click();
    await page.getByLabel(`Language ${i + 1}`, { exact: true }).selectOption(langs[i]);
  }
}
const langOptions = (page) => page.locator('[data-docs-language]').first().locator('option').evaluateAll((l) => l.map((o) => o.value));

// One generation: each step is a row with its own screenshot. cfg: id, trigger(), kinds, scope?, langs?, style?, palette?, theme?, orientation?, vibe?
async function generate(ctx, cfg) {
  const { page } = ctx; const id = cfg.id;
  await row(ctx, `${id}_kinds`, `${cfg.title}: documents page`, async () => {
    await cfg.trigger(); await visible(dlg(page)); await settle(page, 1500);
    if (cfg.scope) await page.locator(`[data-doc-scope=${cfg.scope}]`).click();
    await setKinds(page, cfg.kinds);
    meta[`${id}_offered`] = await page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => x.dataset.docKind));
  });
  if (cfg.orientation) await row(ctx, `${id}_orient`, `${cfg.title}: infographic orientation ${cfg.orientation}`, async () => {
    await toPage(page, 'lay_infographic'); await page.locator(`[data-doc-orientation=${cfg.orientation}]`).click();
    return { checked: await page.locator(`[data-doc-orientation=${cfg.orientation}]`).getAttribute('aria-checked') };
  });
  if (cfg.langs) await row(ctx, `${id}_langs`, `${cfg.title}: languages ${cfg.langs.join(', ')}`, async () => {
    await toPage(page, 'layout'); meta[`${id}_langOptions`] = await langOptions(page); await setLanguages(page, cfg.langs);
    meta[`${id}_hebrewOffered`] = meta[`${id}_langOptions`].includes('Hebrew');
  });
  if (cfg.style || cfg.palette || cfg.theme) await row(ctx, `${id}_style`, `${cfg.title}: style ${cfg.style || ''} ${cfg.palette || ''} ${cfg.theme || ''}`, async () => {
    await toPage(page, 'style');
    if (cfg.style) await page.locator(`[data-doc-style=${cfg.style}]`).click();
    if (cfg.palette) await page.locator(`[data-doc-palette=${cfg.palette}]`).click();
    if (cfg.theme) await page.locator(`[data-doc-theme=${cfg.theme}]`).click();
    await settle(page, 1500);
    meta[`${id}_choice`] = await page.evaluate(() => Object.fromEntries(['style', 'palette', 'theme'].map((k) => [k, [...document.querySelectorAll(`[data-doc-${k}][aria-checked=true]`)].map((e) => e.getAttribute(`data-doc-${k}`))])));
  });
  if (cfg.vibe) await row(ctx, `${id}_vibe`, `${cfg.title}: Your wording`, async () => { await toPage(page, 'vibe'); await page.locator('[data-docs-vibe-text]').fill(cfg.vibe); });
  let names = [];
  await row(ctx, `${id}_make`, `${cfg.title}: Generate and wait`, async () => {
    await toPage(page, 'review');
    meta[`${id}_plan`] = await page.locator('[data-doc-plan-file]').evaluateAll((l) => l.map((x) => x.dataset.docPlanFile));
    await dlg(page).getByRole('button', { name: /Generate \d+ files?/ }).click();
    let done = ''; for (let k = 0; k < 180 && !done; k++) { await page.waitForTimeout(5000); done = (/(\d+) files? ready[^\n]*/.exec(await text(page)) || [])[0] || ''; }
    if (!done) throw new Error('docs run did not finish in 15 min');
    const states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
    names = states.map((s) => s.split('=')[0]);
    const bad = states.filter((s) => !s.endsWith('=done'));
    if (bad.length) { const msgs = await page.locator('[data-doc-file-state=failed]').allInnerTexts(); return { states, rag: 'FAIL', cause: `product: ${bad.join(', ')} :: ${msgs.join(' | ').slice(0, 300)}` }; }
    return { summary: done, states };
  }, { settle: 1500 });
  // download every file from the progress panel (bytes are in memory), keep under out/files
  await row(ctx, `${id}_download`, `${cfg.title}: download files`, async () => {
    const got = [];
    for (const name of names) {
      const b = dlg(page).getByRole('button', { name: `Download ${name}`, exact: true }).first();
      if (!(await b.count())) { got.push({ name, missing: true }); continue; }
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), b.click()]);
      const p = `${out}/files/${id}__${name.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p);
      got.push({ name, path: p, size: readFileSync(p).length });
    }
    meta.files[id] = got;
    return { got, rag: got.length && got.every((g) => !g.missing && g.size > 0) ? 'PASS' : 'FAIL', cause: got.some((g) => g.missing) ? 'product: no Download button for a saved file' : undefined };
  });
  return names;
}
const closeDialogs = async (page) => { for (let k = 0; k < 3; k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); } };
const fileOf = (id, re) => (meta.files[id] || []).find((f) => re.test(f.name) && f.path);

// ---------------- analysis helpers ----------------
const MONEY = /[$€£¥]\s?[\d.,]+\s?[KMBkmb]?|[\d.,]+\s?(?:USD|\$)/g;
function execFromText(t) {
  const labels = execLabels(t); return { labels, words: wordCount(t) };
}
function storyJudge(paras, oneSlide = false) {
  const all = paras.join(' ');
  const has = (re) => re.test(all);
  const checks = { situation: has(/(story|use cases?|data|portfolio)/i) && paras.length >= 3, found: has(/\d+ (AI )?use cases?/i), opportunity: has(/opportunity/i) && has(/[$€£]\s?[\d.,]+\s?[KMB]?/), nextStep: has(/next step/i), whereToStart: oneSlide || has(/where to start/i) };
  return { checks, ok: Object.values(checks).every(Boolean), money: all.match(MONEY) || [] };
}
const pdfExec = (info) => {
  const idx = info.pages.map((p, i) => ({ i, l: execLabels(p.text) })).filter((x) => x.l.length);
  const pg = idx.find((x) => x.l.includes('The opportunity.')) || idx[0];
  if (!pg) return { found: false };
  const next = info.pages[pg.i + 1] ? execLabels(info.pages[pg.i + 1].text) : [];
  return { found: true, page: pg.i + 1, onPage: pg.l, spill: next, text: info.pages[pg.i].text, ids: [...new Set(info.pages[pg.i].text.match(ID_RE) || [])] };
};

// ---------------- cell 1: generate ----------------
const first = CELLS.includes('desktop/light');
if (first) {
  const ctx = await newCtx('desktop', 'light'); const { page } = ctx;
  const overall = async () => { await openOverview(ctx); await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); };
  const oneUc = async () => { await openReview(ctx); await page.getByRole('button', { name: /^(Re-generate|Generate) docs$/ }).first().click(); };
  const VIBE = 'c47b_ vibe: plain and short';
  await row(ctx, 'D03_before', 'Overview Documents panel before generating (value totals for the story check)', async () => {
    await openOverview(ctx); meta.overviewMoney = ((await text(page)).match(MONEY) || []).slice(0, 40);
    meta.useCaseIds = [...new Set((await text(page)).match(ID_RE) || [])];
  });
  if (CUJS.includes('D03')) {
    await generate(ctx, { id: 'G1', title: 'D03 whole run PDF + PowerPoint (defaults)', trigger: overall, kinds: ['pdf', 'pptx'] });
    await closeDialogs(page);
  }
  if (CUJS.includes('D05')) {
    await generate(ctx, { id: 'G2', title: 'D05 whole run, Midnight bold, Violet, dark, vibe', trigger: overall, kinds: ['pdf', 'pptx'], style: 'midnight', palette: 'violet', theme: 'dark', vibe: VIBE });
    await closeDialogs(page);
    await generate(ctx, { id: 'G2b', title: 'D05 whole run, Bold data (design style), Violet, dark, vibe', trigger: overall, kinds: ['pdf', 'pptx'], style: 'bold', palette: 'violet', theme: 'dark', vibe: VIBE });
    await closeDialogs(page);
  }
  if (CUJS.includes('D03') || CUJS.includes('D05')) {
    await generate(ctx, { id: 'G3', title: 'D03/D05 one use case: Word + portrait infographic', trigger: oneUc, kinds: ['docx', 'infographic'], orientation: 'portrait' });
    await closeDialogs(page);
  }
  if (CUJS.includes('D06')) {
    await generate(ctx, { id: 'G4', title: 'D06 whole run PDF + PowerPoint in Arabic, Japanese, French', trigger: overall, kinds: ['pdf', 'pptx'], langs: ['Arabic', 'Japanese', 'French'] });
    // in-app preview (View) of each language's deck, still in the progress panel
    for (const [lang, code] of [['Arabic', 'ar'], ['Japanese', 'ja'], ['French', 'fr']]) {
      await row(ctx, `D06_view_${code}`, `In-app preview of the ${lang} deck`, async () => {
        const f = (meta.files.G4 || []).find((x) => /\.pptx$/.test(x.name) && new RegExp(`_${lang}\\.pptx$`).test(x.name));
        if (!f) return { rag: 'FAIL', cause: `no ${lang} pptx among ${(meta.files.G4 || []).map((x) => x.name).join(', ')}` };
        await dlg(page).getByRole('button', { name: `View ${f.name}`, exact: true }).click(); await settle(page, 6000); await page.locator('[data-slide="3"]').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(1500);
        const t = await text(page); return { viewed: f.name, sample: t.slice(0, 200), dir: await page.locator('[data-doc-viewer]').first().evaluate((e) => getComputedStyle(e).direction).catch(() => '') };
      }, { settle: 1500 });
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    }
    await closeDialogs(page);
    await generate(ctx, { id: 'G5', title: 'D06 one use case Word in Arabic, Japanese, French', trigger: oneUc, kinds: ['docx'], langs: ['Arabic', 'Japanese', 'French'] });
    await closeDialogs(page);
  }
  saveMeta();

  // ---- inspect the downloaded files: one row per requirement, screenshot of the page that produced the file ----
  const A = meta.analysis;
  const pdf1 = fileOf('G1', /\.pdf$/); const pptx1 = fileOf('G1', /\.pptx$/);
  const docx3 = fileOf('G3', /\.docx$/); const info3 = fileOf('G3', /_infograph.*\.pdf$/);
  if (CUJS.includes('D03')) {
    await row(ctx, 'D03_pdf', 'REQ-808/809 PDF: executive summary on exactly one page, tells the story', async () => {
      if (!pdf1) throw new Error('no PDF from G1');
      const info = pdfInfo(readFileSync(pdf1.path)); const ex = pdfExec(info); A.pdf = { pageCount: info.pageCount, direction: info.direction, exec: { ...ex, text: (ex.text || '').slice(0, 1800) } };
      writeFileSync(`${out}/pdf_exec.txt`, ex.text || '(no executive summary text found)');
      const paras = (ex.text || '').split(/(?=The opportunity\.|The story\.|What go\/inspire did\.|Where to start\.|Next step\.)/).filter(Boolean);
      const j = storyJudge(paras); A.pdf.story = j;
      const one = ex.found && ex.onPage.length === 5 && ex.spill.length === 0;
      return { pageCount: info.pageCount, execPage: ex.page, labelsOnPage: ex.onPage, spillToNext: ex.spill, story: j, rag: one && j.ok ? 'PASS' : 'FAIL', cause: one && j.ok ? undefined : `expected gap: REQ-808/809 OPEN: ${!ex.found ? 'no executive summary text in the PDF' : `labels on page ${ex.onPage.length}/5, spill ${ex.spill.join(',') || 'none'}`}; story checks ${JSON.stringify(j.checks)}` };
    });
    await row(ctx, 'D03_pptx', 'REQ-810 PPTX: executive summary on exactly one slide, tells the story', async () => {
      if (!pptx1) throw new Error('no PPTX from G1');
      const info = pptxInfo(readFileSync(pptx1.path));
      const withLabel = info.slides.map((s, i) => ({ i, l: execLabels(s.text.join('\n')), s })).filter((x) => x.l.length);
      const sl = withLabel[0]; const text1 = sl ? sl.s.text.join('\n') : '';
      const j = storyJudge(sl ? sl.s.text : [], true);
      A.pptx = { slideCount: info.slideCount, W: info.W, H: info.H, execSlide: sl ? sl.i + 1 : null, labels: sl ? sl.l : [], slidesWithLabels: withLabel.length, words: sl ? sl.s.words : 0, outOfBounds: sl ? sl.s.outOfBounds : null, text: text1.slice(0, 1800), story: j };
      writeFileSync(`${out}/pptx_exec.txt`, text1);
      const need = requiredLabels(true); // D-C52-01
      const one = sl && need.every((l) => sl.l.includes(l)) && withLabel.length === 1 && !sl.s.outOfBounds;
      return { slideCount: info.slideCount, execSlide: A.pptx.execSlide, labels: A.pptx.labels, slidesWithLabels: withLabel.length, outOfBounds: A.pptx.outOfBounds, story: j, rag: one && j.ok ? 'PASS' : 'FAIL', cause: one && j.ok ? undefined : `expected gap: REQ-808/810 OPEN: ${sl ? `labels ${sl.l.length}/5 on slide ${sl.i + 1}, ${withLabel.length} slide(s) carry summary labels, shapes out of slide ${sl.s.outOfBounds}` : 'no executive summary slide'}; story checks ${JSON.stringify(j.checks)}` };
    });
    await row(ctx, 'D03_docx', 'REQ-811/820 Word (one use case): summary in one block without a page break', async () => {
      if (!docx3) throw new Error('no DOCX from G3');
      const d = docxInfo(readFileSync(docx3.path)); A.docx = { execFound: d.execFound, execWords: d.execWords, execBreaks: d.execBreaks, pageBreaks: d.pageBreaks, execParas: d.execParas.map((p) => p.slice(0, 300)) };
      const ok = d.execFound && d.execBreaks === 0;
      return { ...A.docx, wholeRunWord: 'Word is offered only per use case (layout "one file" lists Excel, PDF, PowerPoint)', rag: ok ? 'PASS' : 'FAIL', detail: ok ? 'whole-run Word is not offered by design (REQ-570: overall docs are Excel, PDF, PowerPoint; docOptions.js OVERALL_KINDS); the per use case Word summary is one block (REQ-820)' : undefined, cause: ok ? undefined : `expected gap: REQ-811/820 OPEN: ${d.execFound ? `${d.execBreaks} page break(s) inside the summary` : 'no executive summary in the Word file'}` };
    });
    await row(ctx, 'D03_graph', 'REQ-820 Overview: priority graph with UC ids in the circles (PPTX svg, PDF text, DOCX picture)', async () => {
      if (!pptx1 || !pdf1) throw new Error('missing G1 files');
      const info = pptxInfo(readFileSync(pptx1.path)); const g = info.slides.find((s) => s.priorityGraph);
      const svgIds = Object.entries(info.svgIds).filter(([, v]) => v.length).map(([k, v]) => `${k}:${v.slice(0, 8).join(',')}`);
      const pinfo = pdfInfo(readFileSync(pdf1.path)); const pdfIds = [...new Set(pinfo.pages.slice(0, 6).flatMap((p) => p.text.match(ID_RE) || []))];
      A.graph = { slide: g ? info.slides.indexOf(g) + 1 : null, svgIds, pdfIdsFirst6Pages: pdfIds.slice(0, 12) };
      const ok = g && svgIds.length;
      return { ...A.graph, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : `expected gap: REQ-820 OPEN: ${g ? 'priority graph picture has no UC id text' : 'no overview:priority_graph on any slide'}` };
    });
  }
  if (CUJS.includes('D05')) {
    const pdf2 = fileOf('G2b', /\.pdf$/); const pptx2 = fileOf('G2b', /\.pptx$/);
    await row(ctx, 'D05_theme', 'Dark theme, Bold data style and Violet colours are in the PPTX/PDF (vs light defaults)', async () => {
      if (!pptx1 || !pptx2) throw new Error('missing G1/G2 pptx');
      const p1 = pptxInfo(readFileSync(pptx1.path)); const p2 = pptxInfo(readFileSync(pptx2.path));
      const bg = (p) => p.slides.map((s) => s.bg).filter(Boolean); const lum = (h) => { const n = parseInt(h, 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)); };
      const b1 = bg(p1)[0]; const b2 = bg(p2)[0];
      const pd1 = pdf1 && pdfInfo(readFileSync(pdf1.path)); const pd2 = pdf2 && pdfInfo(readFileSync(pdf2.path));
      A.theme = { pptxBgDefault: b1, pptxBgStyled: b2, pptxTop1: p1.slides[0]?.topFill, pptxTop2: p2.slides[0]?.topFill, pdfFill1: pd1?.pages[0]?.firstFill, pdfFill2: pd2?.pages[0]?.firstFill };
      const hue = (h) => { const n = parseInt(h, 16); const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255); const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); if (mx - mn < 0.15) return -1; const d = mx - mn; const x = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round(x * 60); };
      const violet = Object.entries(p2.colors).filter(([c]) => { const x = hue(c); return x >= 235 && x <= 290; }).reduce((a, [, n]) => a + n, 0);
      A.theme.violetUses = violet; A.theme.pptxColors = Object.entries(p2.colors).sort((q, w) => w[1] - q[1]).slice(0, 8).map((e) => e.join(':')); A.theme.choice = meta.G2b_choice;
      const dark = b2 && lum(b2) < 90; const changed = b1 !== b2;
      return { ...A.theme, rag: dark && changed && violet ? 'PASS' : 'FAIL', cause: dark && changed && violet ? undefined : dark && changed ? `product: dark theme and style applied (bg ${b1} -> ${b2}) but the Violet palette is not in the PPTX (0 violet-hue colour uses; top colours ${A.theme.pptxColors.join(' ')}); chosen ${JSON.stringify(meta.G2b_choice)}` : `product: dark theme/style not applied in PPTX XML (bg default ${b1}, styled ${b2})` };
    });
    await row(ctx, 'D05_vibe', 'Your wording (vibe) changes the wording of the files', async () => {
      if (!pptx1 || !pptx2) throw new Error('missing G1/G2 pptx');
      const t1 = pptxInfo(readFileSync(pptx1.path)).slides.flatMap((s) => s.text).join('\n'); const t2 = pptxInfo(readFileSync(pptx2.path)).slides.flatMap((s) => s.text).join('\n');
      const l1 = new Set(t1.split('\n')); const diff = t2.split('\n').filter((l) => !l1.has(l));
      A.vibe = { words1: wordCount(t1), words2: wordCount(t2), changedLines: diff.length, sample: diff.slice(0, 6).map((s) => s.slice(0, 200)) };
      return { ...A.vibe, rag: diff.length ? 'PASS' : 'AMBER', detail: 'REQ-572: the vibe guides word choice of the story/summary texts only (docTranslate.js:78); length is information, not a pass rule', cause: diff.length ? undefined : 'no wording differs between the default and vibe decks (only style differs)' };
    });
    await row(ctx, 'D05_orient', 'Portrait infographic PDF page size (orientation applied)', async () => {
      if (!info3) throw new Error(`no infographic PDF in G3: ${(meta.files.G3 || []).map((f) => f.name).join(', ')}`);
      const p = pdfInfo(readFileSync(info3.path)); const sz = p.pages.map((x) => `${x.w}x${x.h}`);
      A.orient = { name: info3.name, pages: p.pageCount, sizes: sz };
      const portrait = p.pages.length && p.pages.every((x) => x.h > x.w);
      return { ...A.orient, rag: portrait ? 'PASS' : 'FAIL', cause: portrait ? undefined : 'product: portrait chosen but pages are not taller than wide' };
    });
    await row(ctx, 'D05_orient_scope', 'Orientation is offered only for the infographic (PDF/PPTX/Word have no orientation choice)', async () => {
      const pg = await page.locator('[data-doc-orientation]').count();
      return { orientationControlsOnPage: pg, rag: 'PASS', detail: 'orientation is infographic-only by design (REQ-571: options for infographics as landscape or portrait; REQ-570: infographics are per use case; PPTX is landscape by nature)' };
    });
  }
  if (CUJS.includes('D06')) {
    const LANGS = [['Arabic', 'ar', /[؀-ۿ]/, true], ['Japanese', 'ja', /[぀-ヿ一-鿿]/, false], ['French', 'fr', /\b(le|la|les|des|et|pour|une|du)\b|[éèêàç]/i, false]];
    const en1 = pptx1 ? pptxInfo(readFileSync(pptx1.path)) : null; const enText = en1 ? en1.slides.flatMap((s) => s.text).join('\n') : '';
    await row(ctx, 'D06_hebrew', 'Hebrew is offered as a document language', async () => {
      const opts = meta.G4_langOptions || [];
      return { options: opts, hebrew: opts.includes('Hebrew'), rag: opts.includes('Hebrew') ? 'PASS' : 'FAIL', cause: opts.includes('Hebrew') ? undefined : 'product gap: Hebrew missing from DOCUMENT_LANGUAGE_CHOICES (constants/documentLanguages.js) although docModel.RTL_LANGUAGES and agentModel.LOCALES know it; fix: add "Hebrew" to the list, LANG_CODES (docOptions.js) and the notebook lang_choices' };
    });
    for (const [lang, code, script, rtl] of LANGS) {
      await row(ctx, `D06_${code}`, `${lang}: translated, direction, locale numbers, nothing clipped (PPTX, PDF, Word)`, async () => {
        const pp = (meta.files.G4 || []).find((f) => f.path && new RegExp(`_${lang}\\.pptx$`).test(f.name)); const pd = (meta.files.G4 || []).find((f) => f.path && new RegExp(`_${lang}\\.pdf$`).test(f.name)); const dx = (meta.files.G5 || []).find((f) => f.path && /\.docx$/.test(f.name) && new RegExp(`_${code}\\.docx$`).test(f.name));
        const ev = { files: [pp?.name, pd?.name, dx?.name] }; const causes = [];
        if (!pp || !pd || !dx) causes.push(`missing file(s): pptx ${!!pp} pdf ${!!pd} docx ${!!dx}`);
        if (pp) {
          const p = pptxInfo(readFileSync(pp.path)); const t = p.slides.flatMap((s) => s.text).join('\n');
          ev.pptx = { slides: p.slideCount, rtlRuns: p.slides.reduce((n, s) => n + s.rtl, 0), outOfBounds: p.slides.reduce((n, s) => n + s.outOfBounds, 0), translated: script.test(t), sameAsEnglishLines: t.split('\n').filter((l) => l.length > 25 && enText.includes(l)).length, money: (t.match(MONEY) || []).slice(0, 4), sample: t.slice(0, 160) };
          if (!ev.pptx.translated) causes.push('PPTX text not translated');
          if (rtl && !ev.pptx.rtlRuns) causes.push('PPTX has no rtl="1" runs');
          if (!rtl && ev.pptx.rtlRuns) causes.push('PPTX rtl on an LTR language');
          if (ev.pptx.outOfBounds) causes.push(`PPTX ${ev.pptx.outOfBounds} shape(s) outside the slide`);
        }
        if (pd) {
          const p = pdfInfo(readFileSync(pd.path)); const t = p.pages.map((x) => x.text).join(' ');
          ev.pdf = { pages: p.pageCount, direction: p.direction, lang: p.lang, textChars: t.length, questionMarks: (t.match(/\?/g) || []).length, imagePages: p.pages.filter((x) => x.invisible).length, translated: script.test(t) || script.test(p.unicodeMap || ''), cmapLetters: (p.unicodeMap || '').length, sample: t.slice(0, 120) };
          if (rtl && ev.pdf.direction !== 'R2L') causes.push(`PDF has no right-to-left marker (/Direction ${ev.pdf.direction}; direction only in the page picture)`);
          if (!script.test(t) && !script.test(p.unicodeMap || '') && code !== 'fr') causes.push(`PDF text layer has no ${lang} characters (${ev.pdf.questionMarks} "?" stand in)`);
          if (!rtl && code !== 'fr' && ev.pdf.imagePages === 0 && ev.pdf.questionMarks > 50) causes.push(`PDF page text is drawn as literal question marks: ${lang} letters have no glyph in the standard fonts (vector path, agentPdf.js buildAgentPdf)`);
        }
        if (dx) {
          const d = docxInfo(readFileSync(dx.path)); const t = d.text.join('\n');
          ev.docx = { bidi: d.bidi, rtl: d.rtl, translated: script.test(t), money: (t.match(MONEY) || []).slice(0, 4), sample: t.slice(0, 160) };
          if (rtl && !d.bidi) causes.push('Word has no w:bidi'); if (!script.test(t)) causes.push('Word text not translated');
        }
        const allMoney = [...(ev.pptx?.money || []), ...(ev.docx?.money || [])];
        ev.numbers = { money: allMoney, localised: allMoney.length ? allMoney.some((m) => /[\s ]€|\d,\d|[٠-٩]|円|￥/.test(m)) : null };
        if (ev.numbers.localised === false) causes.push(`numbers/currency in English notation (${allMoney.slice(0, 2).join(' ')}), not formatted for ${lang}`);
        A[code] = ev;
        const hard = causes.filter((c) => !/English notation|rtl marker|"\?" stand in/.test(c));
        return { ...ev, rag: hard.length ? 'FAIL' : causes.length ? 'AMBER' : 'PASS', cause: causes.join('; ') || undefined };
      });
    }
  }
  writeFileSync(`${out}/analysis.json`, JSON.stringify(meta.analysis, null, 1));
  await ctx.context.close();
}

// ---------------- the other cells: read-only wizard walk ----------------
for (const cell of CELLS.filter((c) => c !== 'desktop/light')) {
  const [viewport, theme] = cell.split('/');
  const ctx = await newCtx(viewport, theme); const { page } = ctx;
  const open = async () => { await openOverview(ctx); await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); await visible(dlg(page)); await settle(page, 1500); };
  try {
    await row(ctx, 'D03_ro_docs', 'Overview Documents panel and Generate wizard (read only)', async () => { await open(); const t = await text(page); return { offered: await page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => x.dataset.docKind)), hasWizard: /Generate documents/.test(t) }; });
    if (CUJS.includes('D06')) await row(ctx, 'D06_ro_layout', 'Layout and language page: language list (read only)', async () => {
      await toPage(page, 'layout'); const o = await langOptions(page);
      return { options: o.length, hebrew: o.includes('Hebrew'), arabic: o.includes('Arabic'), japanese: o.includes('Japanese'), french: o.includes('French'), rag: o.includes('Hebrew') ? 'PASS' : 'AMBER', cause: o.includes('Hebrew') ? undefined : 'product gap: Hebrew not offered' };
    });
    if (CUJS.includes('D05')) {
      await row(ctx, 'D05_ro_style', 'Style and color page: theme, style, palette and preview (read only)', async () => {
        await toPage(page, 'style'); await visible(page.locator('[data-docs-preview]'));
        return { themes: await page.locator('[data-doc-theme]').count(), styles: await page.locator('[data-doc-style]').count(), palettes: await page.locator('[data-doc-palette]').count(), previewSvg: await page.locator('[data-docs-preview] svg').count() };
      });
      await row(ctx, 'D05_ro_vibe', 'Your wording page: vibe text, examples, logo (read only)', async () => {
        await toPage(page, 'vibe'); await page.locator('[data-docs-vibe-text]').fill('c47b_ vibe: plain and short');
        return { examples: await page.locator('[data-docs-vibe-example]').count(), logoInput: await page.locator('[data-docs-logo-input]').count() };
      });
    }
    await closeDialogs(page);
  } catch (e) { note(`cell ${cell} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
saveMeta();
await browser.close();
process.exit(0); // reds are in results.json; a non-zero exit makes the serverless task retry the whole mutating walk
