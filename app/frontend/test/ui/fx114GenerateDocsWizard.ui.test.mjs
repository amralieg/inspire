// FX-114 (REQ-503): "✦ Strategy Docs" shows in the selection toolbar when one or more use cases are selected, and is hidden when none is.
// It opens a multi-page wizard (approved wireframe v2: "do not stuff too many things in one page, split into pages inside the wizard"):
// Documents, Layout and language, What to include, Style and color (live SVG preview), Excel columns (only when Excel is chosen), Review and
// generate. Files are made in the browser (runtime A) and saved through POST /api/inspire/docs/save (FX-115, mocked here), one per planned
// file, then "N files ready" and Go to Assets. A second language is translated through POST /api/inspire/docs/translate (FX-115, mocked).
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { planFiles, defaultDocOptions, CONTENT_BLOCKS, EXCEL_COLUMNS } from '../../src/lib/docgen/docOptions.js';
import { DOC_STYLES } from '../../src/lib/docgen/docStyles.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const SAVED = { version: 2, answers: { shape: 2, currency: 'USD', attribution_pct: 100, drivers: {}, calculated: true }, saved_at: '2026-11-20T10:42:00Z', saved_by: 'p@example.com', stale: false,
  yearly: { verb: 'REDUCE COST', period: 'Per Year', currency: 'USD', total: { unit: 'USD', amount: 2400000 }, calculated: true, estimated: false,
    parts: [{ id: 'a', label: 'Fewer lost customers', amount: 1500000 }, { id: 'b', label: 'Lower offer cost', amount: 900000 }], attribution_pct: 100 } };
const PICKED = [{ id: 'N01-U01', name: 'Predict churn' }, { id: 'N01-U02', name: 'Score upsell' }];
const MAGIC = { png: [0x89, 0x50, 0x4e, 0x47], pdf: [0x25, 0x50, 0x44, 0x46], pptx: [0x50, 0x4b], xlsx: [0x50, 0x4b] };

function backend({ failName = null } = {}) {
  const calls = { saves: [], translates: [], exports: [], bytes: {} };
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: { 'N01-U01': SAVED } }));
    app.post('/api/inspire/docs/save', (req, res) => {
      calls.saves.push(req.body); // REQ-121: the auto-built strategy PDF is counted too, so the tests prove it saves exactly once
      if (req.body.name === failName) return res.status(500).json({ error: 'The workspace refused the write.' });
      const bytes = Buffer.from(String(req.body.content_base64 || ''), 'base64');
      calls.bytes[`${req.body.folder}/docs_${req.body.session_id}/${req.body.name}`] = bytes;
      // REQ-665: the real route (backend implementRoutes.js /api/inspire/docs/save) saves into <folder>/docs_<session id>/<name> (REQ-621) and answers that path.
      res.json({ path: `${req.body.folder}/docs_${req.body.session_id}/${req.body.name}`, name: req.body.name, size: bytes.length });
    });
    app.post('/api/inspire/docs/translate', (req, res) => {
      calls.translates.push(req.body);
      res.json({ language: req.body.language, texts: Object.fromEntries(Object.entries(req.body.texts || {}).map(([k, v]) => [k, `AR ${v}`])) });
    });
    app.get('/api/workspace/export', (req, res) => {
      const path = String(req.query.path || '');
      calls.exports.push(path);
      const bytes = calls.bytes[path];
      if (!bytes || /broken/.test(path)) return res.status(404).json({ error: `go/inspire could not read that file: Path (${path}) doesn't exist.` });
      res.setHeader('Content-Disposition', `attachment; filename="${path.split('/').pop()}"`);
      return res.send(bytes);
    });
    app.get('/api/workspace/list', (_req, res) => res.json({ files: [{ name: 'Acme-dbx_inspire.pdf', path: `${GENERATED}/acme/Acme-dbx_inspire.pdf`, is_directory: false }] }));
  };
  return { calls, mount };
}

async function openResults(mount, viewport = { width: 1440, height: 900 }) {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  await ui.page.setViewportSize(viewport);
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  return ui;
}
const pick = async (page, names) => { for (const n of names) await page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check(); };
const genButton = (page) => page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Strategy Docs/ });
const on = async (loc) => (await loc.getAttribute('aria-checked')) === 'true';
const currentPage = async (dialog) => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
const next = (dialog) => dialog.getByRole('button', { name: /^Next/ }).click();
const poll = async (check, what, timeout = 30000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};
async function openWizard(page) {
  await pick(page, PICKED.map((p) => p.name));
  await genButton(page).click();
  const dialog = page.getByRole('dialog', { name: /Strategy Docs/ });
  await dialog.waitFor();
  return dialog;
}

test('W1: Strategy Docs shows only while one or more use cases are selected', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const bar = page.locator('[data-value-bulk-bar]');
    assert.equal(await genButton(page).count(), 0, 'hidden with none selected');
    await pick(page, ['Predict churn']);
    await bar.waitFor();
    await genButton(page).waitFor();
    assert.match((await genButton(page).innerText()).trim(), /^Strategy Docs for 1$/);
    await page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).uncheck();
    await poll(async () => (await genButton(page).count()) === 0, 'Strategy Docs hidden again');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('W2: the wizard is split into pages: one section per page, an Excel columns page only when Excel is chosen, and each page fits a 1280x800 screen', async () => {
  const ui = await openResults(backend().mount, { width: 1280, height: 800 });
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    const text = await dialog.innerText();
    for (const p of PICKED) assert.ok(text.includes(p.name), `the header names ${p.name}`);
    assert.ok((await dialog.locator('[data-docs-step]').count()) >= 5, 'a step indicator with every page');
    assert.equal(await currentPage(dialog), 'documents');
    for (const kind of ['pptx', 'pdf', 'xlsx']) assert.ok(await on(dialog.locator(`[data-doc-kind="${kind}"]`)), `${kind} on by default`);
    assert.equal(await dialog.locator('[data-doc-kind="infographic"]').count(), 0, 'C28: the overall documents have no infographic'); // C28 (REQ-570)
    assert.equal(await dialog.locator('[data-doc-style]:visible').count(), 0, 'styles are not on the documents page');
    assert.equal(await dialog.locator('[data-doc-column]:visible').count(), 0, 'columns are not on the documents page');
    const seen = [];
    const fits = async () => {
      const box = await dialog.boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= 800 + 1, `page ${seen.at(-1)} fits: ${JSON.stringify(box)}`);
    };
    seen.push(await currentPage(dialog)); await fits();
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) { await next(dialog); seen.push(await currentPage(dialog)); await fits(); }
    assert.deepEqual(seen, ['documents', 'lay_pptx', 'lay_pdf', 'layout', 'include', 'style', 'columns', 'vibe', 'review']); // C28: Vibe your docs is the last step
    // Back to Documents, turn Excel off: the Excel columns page is gone.
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'documents'; i += 1) await dialog.getByRole('button', { name: /^Back/ }).click();
    await dialog.locator('[data-doc-kind="xlsx"]').click();
    assert.equal(await on(dialog.locator('[data-doc-kind="xlsx"]')), false);
    const without = [await currentPage(dialog)];
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) { await next(dialog); without.push(await currentPage(dialog)); }
    assert.deepEqual(without, ['documents', 'lay_pptx', 'lay_pdf', 'layout', 'include', 'style', 'vibe', 'review']);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('W3: layout and language, the content blocks, eight styles with palettes and a brand color, and a live SVG preview redrawn on each click', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await next(dialog); await next(dialog); await next(dialog); // L5b: the PowerPoint and PDF layout pages come first
    assert.equal(await currentPage(dialog), 'layout');
    assert.equal(await dialog.locator('input[type=radio][name="docs-layout"][value="one"]').isChecked(), true, 'one file for all by default');
    assert.equal(await dialog.locator('input[type=radio][name="docs-layout"][value="each"]').count(), 1);
    const lang = dialog.locator('select[data-docs-language]').first();
    assert.equal(await lang.inputValue(), 'English', "the run's language");
    await next(dialog);
    assert.equal(await currentPage(dialog), 'include');
    assert.equal(await dialog.locator('[data-doc-block]').count(), CONTENT_BLOCKS.length);
    for (const id of defaultDocOptions().blocks) assert.ok(await on(dialog.locator(`[data-doc-block="${id}"]`)), `${id} on by default`);
    await next(dialog);
    assert.equal(await currentPage(dialog), 'style');
    assert.equal(await dialog.locator('[data-doc-style]').count(), DOC_STYLES.length);
    assert.ok((await dialog.locator('[data-doc-palette]').count()) >= 4);
    assert.equal(await dialog.locator('input[aria-label="Brand color"]').count(), 1);
    const preview = dialog.locator('[data-docs-preview] > svg');
    await preview.waitFor();
    const before = await preview.evaluate((el) => el.outerHTML);
    assert.ok(before.includes('Predict churn'), 'the preview is the real infographic of the selected use cases');
    await dialog.locator('[data-doc-style="executive"]').click();
    assert.ok(await on(dialog.locator('[data-doc-style="executive"]')));
    await poll(async () => (await preview.evaluate((el) => el.outerHTML)) !== before, 'the preview redraws on a style click', 5000);
    const afterStyle = await preview.evaluate((el) => el.outerHTML);
    await dialog.locator('input[aria-label="Brand color"]').fill('#123ABC');
    await poll(async () => (await preview.evaluate((el) => el.outerHTML)).toLowerCase().includes('#123abc'), 'a brand color leads the preview', 5000);
    assert.notEqual(await preview.evaluate((el) => el.outerHTML), afterStyle);
    await next(dialog);
    assert.equal(await currentPage(dialog), 'columns');
    assert.equal(await dialog.locator('[data-doc-column]').count(), EXCEL_COLUMNS.length);
    for (const id of defaultDocOptions().columns) assert.ok(await on(dialog.locator(`[data-doc-column="${id}"]`)), `${id} on by default`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('W4: Generate saves one real file per planned file into the Assets folder, shows a row per file, then "N files ready" and Go to Assets', async () => {
  const be = backend();
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    const plan = planFiles({ ...defaultDocOptions('English'), businessName: 'Acme', runTotal: 6 }, PICKED.map((p) => ({ No: p.id })));
    assert.equal(await dialog.locator('[data-doc-plan-file]').count(), plan.length, 'the review lists the planned files');
    assert.ok(!/Assets/i.test(await dialog.innerText()), 'RC11-C2-02 (REQ-568): the review says Documents, never Assets');
    await dialog.getByRole('button', { name: new RegExp(`^✦?\\s*Generate ${plan.length} files$`) }).click();
    await poll(async () => (await dialog.innerText()).includes(`${plan.length} files ready`), `${plan.length} files ready`, 90000);
    assert.ok(!/Assets/i.test(await dialog.innerText()), 'the result says Documents, never Assets');
    // REQ-121: the run also saves the auto-built strategy PDF (strategyDoc.js:41), exactly once.
    assert.equal(be.calls.saves.filter((s) => s.name === 'Acme_strategy.pdf').length, 1, 'the strategy PDF saves exactly once');
    assert.deepEqual(be.calls.saves.map((s) => s.name).sort(), [...plan.map((f) => f.name), 'Acme_strategy.pdf'].sort(), 'one save per planned file plus the strategy PDF, named as planned');
    for (const s of be.calls.saves) {
      assert.equal(s.session_id, '42');
      assert.equal(s.inspire_database, 'main.inspire');
      assert.ok(String(s.folder).startsWith(GENERATED), `saved into the run's Assets folder: ${s.folder}`);
      const bytes = Buffer.from(s.content_base64, 'base64');
      const ext = s.name.split('.').pop();
      assert.ok(bytes.length > 200, `${s.name} has content`);
      assert.deepEqual([...bytes.subarray(0, MAGIC[ext].length)], MAGIC[ext], `${s.name} is a real .${ext}`);
      if (s.name === 'Acme_strategy.pdf') continue; // saved silently, it has no row in the dialog
      assert.equal(await dialog.locator(`[data-doc-file="${s.name}"]`).getAttribute('data-doc-file-state'), 'done');
    }
    assert.equal(be.calls.translates.length, 0, 'English needs no translation');
    const marked = await page.evaluate(() => JSON.parse(sessionStorage.getItem('inspire:new-docs:42') || '[]'));
    assert.deepEqual([...marked].sort(), be.calls.saves.map((s) => `${s.folder}/docs_${s.session_id}/${s.name}`).sort(), 'the saved paths are marked new for Assets');
    await dialog.getByRole('button', { name: 'Go to Documents' }).click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('[data-results-nav-item="overview"]').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('[data-overview-panel="documents"]').getAttribute('aria-current'), 'page');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('W5: a second language is translated through the App once and adds a file set per language; a failed save names its file and the reason, the rest are saved', async () => {
  const arabicXlsx = planFiles({ ...defaultDocOptions('English'), kinds: ['xlsx'], languages: ['English', 'Arabic'], businessName: 'Acme', runTotal: 6 }, PICKED.map((p) => ({ No: p.id }))).find((f) => f.language === 'Arabic').name; // C38-C03br3-05: 2 of 6 selected adds _2_selected
  const be = backend({ failName: arabicXlsx });
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-kind="pptx"]').click();
    await dialog.locator('[data-doc-kind="pdf"]').click();
    await next(dialog);
    await dialog.getByRole('button', { name: /Add a language/ }).click();
    await dialog.locator('select[data-docs-language]').nth(1).selectOption('Arabic');
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    const plan = planFiles({ ...defaultDocOptions('English'), kinds: ['xlsx'], languages: ['English', 'Arabic'], businessName: 'Acme', runTotal: 6 },
      PICKED.map((p) => ({ No: p.id })));
    assert.equal(await dialog.locator('[data-doc-plan-file]').count(), plan.length);
    await dialog.getByRole('button', { name: new RegExp(`Generate ${plan.length} files$`) }).click();
    await poll(async () => (await dialog.locator('[data-doc-file-state="done"]').count()) + (await dialog.locator('[data-doc-file-state="failed"]').count()) === plan.length,
      'every file ends', 90000);
    assert.equal(be.calls.translates.length, 1, 'one translate call for Arabic');
    assert.equal(be.calls.translates[0].language, 'Arabic');
    assert.ok(Object.values(be.calls.translates[0].texts).some((t) => String(t).includes('Predict churn')), 'the use case texts are sent');
    const failed = dialog.locator(`[data-doc-file="${arabicXlsx}"]`); // old literal Acme_use_cases_Arabic.xlsx
    assert.equal(await failed.getAttribute('data-doc-file-state'), 'failed');
    assert.match(await failed.innerText(), /The workspace refused the write/);
    assert.ok((await dialog.innerText()).includes(`${plan.length - 1} ${plan.length - 1 === 1 ? 'file' : 'files'} ready`));
    assert.equal(be.calls.saves.filter((s) => s.name === 'Acme_strategy.pdf').length, 1, 'the strategy PDF saves exactly once');
    assert.deepEqual(be.calls.saves.map((s) => s.name).sort(), [...plan.map((f) => f.name), 'Acme_strategy.pdf'].sort());
  } finally {
    await ui.close();
  }
});

// REQ-662: with Infographic chosen, the infographic questions (orientation and style) are asked on one page only, not again on the
// PowerPoint, PDF and Style pages; every Next click moves one step.
test('W6: Infographic chosen: the infographic picker shows on exactly one page and each Next moves one step (REQ-662)', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-scope="each"]').click();
    // C29: "each use case" ticks the infographic by default (REQ-570), so the test no longer clicks it
    assert.ok(await on(dialog.locator('[data-doc-kind="infographic"]')));
    const withPicker = [];
    const seen = [await currentPage(dialog)];
    for (let i = 0; i < 14 && (await currentPage(dialog)) !== 'review'; i += 1) {
      if (await dialog.locator('[data-docs-infographic-options]:visible').count()) withPicker.push(await currentPage(dialog));
      const before = await currentPage(dialog);
      await next(dialog);
      const after = await currentPage(dialog);
      assert.notEqual(after, before, `REQ-662: one Next click leaves ${before}`);
      seen.push(after);
    }
    assert.equal(withPicker.length, 1, `REQ-662: the infographic orientation and style are asked once, got them on ${JSON.stringify(withPicker)}`);
    assert.equal(seen.at(-1), 'review');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-662 (Amr: "when I select info graphics, I have to click on the wizard three times to move"): with only the infographic picked, the real
// wizard shows no pages that do not apply to it, and every one Next click lands on a page with different visible content.
test('W6b: only Infographic picked: one Next click moves to a new page every time, with no content or Excel-columns page (REQ-662)', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-scope="each"]').click();
    for (const k of ['pptx', 'pdf', 'xlsx']) if (await dialog.locator(`[data-doc-kind="${k}"]`).count() && await on(dialog.locator(`[data-doc-kind="${k}"]`))) await dialog.locator(`[data-doc-kind="${k}"]`).click();
    assert.ok(await on(dialog.locator('[data-doc-kind="infographic"]')), 'only the infographic is ticked');
    const pages = [await currentPage(dialog)];
    const texts = [await dialog.locator('[data-docs-page]:visible').first().innerText()];
    let clicks = 0;
    while (pages.at(-1) !== 'review' && clicks < 12) {
      await next(dialog); clicks += 1;
      pages.push(await currentPage(dialog));
      texts.push(await dialog.locator('[data-docs-page]:visible').first().innerText());
      assert.notEqual(pages.at(-1), pages.at(-2), `REQ-662: Next click ${clicks} stayed on ${pages.at(-1)}`);
      assert.notEqual(texts.at(-1), texts.at(-2), `REQ-662: Next click ${clicks} showed the same content (${pages.join(' > ')})`);
    }
    assert.equal(pages.at(-1), 'review', `reached Review (${pages.join(' > ')})`);
    assert.ok(!pages.includes('include') && !pages.includes('columns'), `REQ-662: no content-blocks or Excel-columns page for an infographic (${pages.join(' > ')})`);
    assert.ok(clicks <= 5, `REQ-662: ${clicks} Next clicks to reach Review (${pages.join(' > ')})`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-663: each style thumbnail is a readable 4:3 crop of the top of the document, not the whole document squeezed into a tall strip.
test('W7: the style thumbnails are readable 4:3 crops, at least 96px wide (REQ-663)', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'style'; i += 1) await next(dialog);
    const thumbs = dialog.locator('[data-doc-style-thumb]');
    await thumbs.first().waitFor();
    const shapes = await thumbs.evaluateAll((els) => Promise.all(els.map(async (img) => {
      await img.decode().catch(() => {});
      const r = img.getBoundingClientRect();
      return { natural: img.naturalWidth / Math.max(1, img.naturalHeight), nw: img.naturalWidth, w: r.width, h: r.height, shown: !!img.offsetParent };
    })));
    assert.ok(shapes.length >= 4, 'a thumbnail per design');
    for (const [i, t] of shapes.entries()) {
      assert.ok(t.natural > 1.2 && t.natural < 1.45, `REQ-663 thumb ${i}: the picture is a 4:3 crop (width/height ${t.natural.toFixed(3)}, 4:3 is 1.333)`);
      assert.ok(t.w >= 96, `REQ-663 thumb ${i}: shown at least 96px wide, got ${t.w}`);
      assert.ok(t.nw > 0, `REQ-663 thumb ${i}: the picture loaded (naturalWidth ${t.nw})`);
      assert.ok(t.w <= t.nw + 1, `REQ-663 thumb ${i}: not upscaled past its natural size (shown ${Math.round(t.w)}px of ${t.nw}px)`);
    }
  } finally {
    await ui.close();
  }
});

// REQ-664/665: Download on a saved row downloads the made file from memory (no workspace export) under its own name.
test('W8: each saved file downloads from the wizard, from memory (REQ-664/665)', async () => {
  const be = backend();
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    const plan = planFiles({ ...defaultDocOptions('English'), businessName: 'Acme', runTotal: 6 }, PICKED.map((p) => ({ No: p.id })));
    await dialog.getByRole('button', { name: new RegExp(`^✦?\\s*Generate ${plan.length} files$`) }).click();
    await poll(async () => (await dialog.innerText()).includes(`${plan.length} files ready`), `${plan.length} files ready`, 90000);
    for (const f of plan) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }).catch(() => null), dialog.getByRole('button', { name: `Download ${f.name}`, exact: true }).click()]);
      assert.ok(dl, `REQ-665: ${f.name} downloads from the wizard (export asked for ${JSON.stringify(be.calls.exports.at(-1))})`);
      assert.ok(be.calls.saves.some((s) => s.name === f.name), `REQ-665: ${f.name} was saved`);
      assert.equal(be.calls.exports.length, 0, 'REQ-664/665: the wizard downloads from memory, not through the workspace');
      assert.equal(dl.suggestedFilename(), f.name);
      // REQ-665: the downloaded file is real, not empty: a PDF starts with %PDF, the others with their format's magic bytes.
      const got = readFileSync(await dl.path());
      assert.ok(got.length > 200, `REQ-665: ${f.name} downloaded ${got.length} bytes`);
      const ext = f.name.split('.').pop();
      if (MAGIC[ext]) assert.deepEqual([...got.subarray(0, MAGIC[ext].length)], MAGIC[ext], `REQ-665: ${f.name} starts with its format's magic bytes`);
      if (ext === 'pdf') assert.equal(got.subarray(0, 5).toString('latin1'), '%PDF-', 'REQ-665: the PDF starts with %PDF');
    }
  } finally {
    await ui.close();
  }
});

// REQ-664: a file that cannot be read shows its problem above the Strategy Docs dialog, never behind it.
test('W9: a download problem inside the Strategy Docs dialog shows above the dialog (REQ-664)', async () => {
  const be = backend();
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-kind="pdf"]').click();
    await dialog.locator('[data-doc-kind="xlsx"]').click(); // PowerPoint only: one file
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    await dialog.getByRole('button', { name: /Generate 1 file$/ }).click();
    await poll(async () => (await dialog.innerText()).includes('1 file ready'), '1 file ready', 90000);
    // REQ-664: a file that cannot be read (the saved copy is gone) says so where the person is looking: above the dialog.
    be.calls.bytes = {};
    // REQ-664/665: Download is served from memory now, so the problem is raised by View, which still reads the workspace.
    await dialog.getByRole('button', { name: `View ${(await dialog.locator('[data-doc-file]').first().getAttribute('data-doc-file'))}`, exact: true }).click();
    const alert = page.locator('[data-file-problem]');
    await alert.waitFor({ timeout: 10000 });
    const onTop = await alert.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(hit && el.contains(hit));
    });
    assert.ok(onTop, 'REQ-664: the download problem is above the Strategy Docs dialog, not hidden behind it');
  } finally {
    await ui.close();
  }
});

// C49-LF-01: the problem is shown inside the Strategy Docs dialog, once (no toast behind it).
test('W10: a View problem shows inside the Strategy Docs dialog, not as a separate toast (C49-LF-01)', async () => {
  const be = backend();
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-kind="pdf"]').click();
    await dialog.locator('[data-doc-kind="xlsx"]').click();
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    await dialog.getByRole('button', { name: /Generate 1 file$/ }).click();
    await poll(async () => (await dialog.innerText()).includes('1 file ready'), '1 file ready', 90000);
    be.calls.bytes = {};
    await dialog.getByRole('button', { name: `View ${(await dialog.locator('[data-doc-file]').first().getAttribute('data-doc-file'))}`, exact: true }).click();
    await dialog.locator('[data-file-problem]').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-file-problem]').count(), 1, 'C49-LF-01: one problem, inside the dialog');
  } finally {
    await ui.close();
  }
});

// w5u: the dialog and the page toast are the same FileProblem alert (same markup), differing only in where it sits.
test('W11: the in-dialog problem and the page toast render the same FileProblem markup (w5u)', async () => {
  const be = backend();
  const ui = await openResults(be.mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    await dialog.locator('[data-doc-kind="pdf"]').click();
    await dialog.locator('[data-doc-kind="xlsx"]').click();
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    await dialog.getByRole('button', { name: /Generate 1 file$/ }).click();
    await poll(async () => (await dialog.innerText()).includes('1 file ready'), '1 file ready', 90000);
    be.calls.bytes = {};
    await dialog.getByRole('button', { name: `View ${(await dialog.locator('[data-doc-file]').first().getAttribute('data-doc-file'))}`, exact: true }).click();
    const alert = dialog.locator('[data-file-problem]');
    await alert.waitFor({ timeout: 10000 });
    const inner = await alert.innerHTML();
    await dialog.getByRole('button', { name: 'Close', exact: true }).last().click({ timeout: 10000 });
    const toast = page.locator('[data-file-problem]');
    await toast.waitFor({ timeout: 10000 });
    assert.equal(await toast.innerHTML(), inner, 'w5u: one FileProblem component at both sites');
  } finally {
    await ui.close();
  }
});

// REQ-663 ("the images for style and color are bad"): every style card shows a rendered page sample, and its words are big enough to read.
test('W7b: every style card shows a rendered page sample whose text reads at 7px or more (REQ-663)', async () => {
  const ui = await openResults(backend().mount);
  const { page } = ui;
  try {
    const dialog = await openWizard(page);
    for (let i = 0; i < 9 && (await currentPage(dialog)) !== 'style'; i += 1) await next(dialog);
    await dialog.locator('[data-doc-style-thumb]').first().waitFor();
    const cards = await dialog.locator('[data-doc-style]').evaluateAll((els) => Promise.all(els.map(async (card) => {
      const img = card.querySelector('[data-doc-style-thumb]');
      if (!img) return { id: card.getAttribute('data-doc-style'), img: false };
      await img.decode().catch(() => {});
      const svg = decodeURIComponent(img.src.split(',')[1] || '');
      const box = Number((svg.match(/viewBox="0 0 ([\d.]+) /) || [])[1]);
      const sizes = [...svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
      const median = sizes[Math.floor(sizes.length / 2)] || 0;
      return { id: card.getAttribute('data-doc-style'), img: true, texts: sizes.length, px: median * img.getBoundingClientRect().width / box };
    })));
    assert.equal(cards.length, DOC_STYLES.length, 'a card per style');
    for (const c of cards) {
      assert.ok(c.img, `REQ-663 ${c.id}: the card shows a rendered page sample`);
      assert.ok(c.texts > 0, `REQ-663 ${c.id}: the sample is a page with words`);
      assert.ok(c.px >= 7, `REQ-663 ${c.id}: its typical word reads at ${c.px.toFixed(1)}px, needs 7px or more`);
    }
  } finally {
    await ui.close();
  }
});
