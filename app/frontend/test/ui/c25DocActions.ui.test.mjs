// C25 (REQ-559 part 3): every generated document can be viewed in place, downloaded, or opened in Assets.
// Amr: "the generate doc must allow customer to download, or view in place, in addition to go to asset".
// View opens a modal inside the App (no navigation): a PDF in an iframe from a blob URL, a PPTX as its slide titles. Download saves the file with its name.
// Go to asset lands on Assets with that file marked. Both the Generate docs result and Results > Assets carry the three actions.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import fs from 'node:fs';
import { jsPDF } from 'jspdf';
import { toDocuments, closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { DOC_KINDS } from '../../src/lib/docgen/docOptions.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const SLIDES = ['Why Acme should act', 'Three use cases that pay back'];

async function pptxBytes() {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<Types/>');
  SLIDES.forEach((t, i) => zip.file(`ppt/slides/slide${i + 1}.xml`, `<p:sld><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`));
  return Buffer.from(await zip.generateAsync({ type: 'uint8array' }));
}

const pptx = await pptxBytes();

const poll = async (check, what, timeout = 90000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

function backend(files) {
  const state = { saves: [], exports: [] };
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    const savedPath = (b) => `${b.folder}${b.session_id ? `/docs_${b.session_id}` : ''}/${b.name}`; // REQ-621 f77320796: the backend saves into docs_<session id>
    app.post('/api/inspire/docs/save', (req, res) => { state.saves.push(req.body); res.json({ path: savedPath(req.body), name: req.body.name, size: 1 }); });
    app.post('/api/inspire/docs/translate', (req, res) => res.json({ language: req.body.language, texts: req.body.texts }));
    app.get('/api/workspace/list', (req, res) => {
      const saved = state.saves.map((s) => ({ name: s.name, path: savedPath(s), is_directory: false, file_size: 1000 }));
      res.json({ files: [...files, ...saved] });
    });
    app.get('/api/workspace/export', (req, res) => {
      state.exports.push(String(req.query.path));
      res.type(String(req.query.path).endsWith('.pptx') ? 'application/octet-stream' : 'application/pdf').send(String(req.query.path).endsWith('.pptx') ? pptx : PDF_BYTES);
    });
  };
  return { state, mount };
}
const asset = (name) => ({ name, path: `${GENERATED}/${name}`, is_directory: false, file_size: 90000 });

async function generateOnly(page, kind) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  await page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check();
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  for (const k of DOC_KINDS) {
    const box = dialog.locator(`[data-doc-kind="${k}"]`);
    // REQ-567/570 (ec0a7e63e): under "Overall" only Excel, PDF and PowerPoint are offered (no Word, no infographic); a kind that is not offered cannot be on.
    if ((await box.count()) === 0) { assert.ok(['infographic', 'docx'].includes(k), 'only Word and the infographic may be absent'); continue; }
    if ((await box.getAttribute('aria-checked')) === (k === kind ? 'false' : 'true')) await box.click();
  }
  for (let i = 0; i < 9 && (await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page')) !== 'review'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
  await dialog.getByRole('button', { name: /^✦?\s*Generate 1 file$/ }).click();
  return page.getByRole('dialog', { name: /Generate documents/ });
}

test('G1: a generated PDF can be viewed in place, downloaded with its name, and found in Documents', async () => {
  const be = backend([]);
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount: be.mount });
  const { page } = ui;
  try {
    const panel = await generateOnly(page, 'pdf');
    // The auto-built strategy PDF is saved too, so the file is the one the panel lists.
    const name = await panel.locator('[data-doc-file]').first().getAttribute('data-doc-file');
    await poll(() => be.state.saves.some((x) => x.name === name), 'the file is saved');
    assert.match(name, /\.pdf$/);
    const row = panel.locator(`[data-doc-file="${name}"]`);
    await poll(async () => (await row.getAttribute('data-doc-file-state')) === 'done', 'the file is done');
    const before = page.url();
    await panel.getByRole('button', { name: `View ${name}`, exact: true }).click();
    const viewer = page.locator('[data-doc-viewer]');
    await viewer.waitFor();
    assert.equal(await viewer.locator('iframe').count(), 1, 'a PDF shows in an iframe');
    assert.match(await viewer.locator('iframe').getAttribute('src'), /^blob:/);
    assert.equal(page.url(), before, 'the address does not change');
    await viewer.getByRole('button', { name: 'Close' }).first().click();
    await viewer.waitFor({ state: 'detached' });
    const [download] = await Promise.all([page.waitForEvent('download'), panel.getByRole('button', { name: `Download ${name}`, exact: true }).click()]);
    assert.equal(download.suggestedFilename(), name);
    await panel.getByRole('button', { name: `Go to document ${name}`, exact: true }).click();
    assert.match(page.url(), /view=overview/);
    await page.locator('[data-asset-focus]').filter({ hasText: name }).first().waitFor();
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('G1c: REQ-664/665 the wizard downloads the made file from memory, even when the workspace export fails (empty user segment path)', async () => {
  const be = backend([]);
  const mount = (app) => { app.get('/api/workspace/export', (req, res) => { be.state.exports.push(String(req.query.path)); res.status(404).json({ error: "Path (/Users//inspire_output/x.pdf) doesn't exist" }); }); be.mount(app); };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  try {
    const panel = await generateOnly(ui.page, 'pdf');
    const name = await panel.locator('[data-doc-file]').first().getAttribute('data-doc-file');
    const row = panel.locator(`[data-doc-file="${name}"]`);
    await poll(async () => (await row.getAttribute('data-doc-file-state')) === 'done', 'the file is done');
    const [download] = await Promise.all([ui.page.waitForEvent('download'), panel.getByRole('button', { name: `Download ${name}`, exact: true }).click()]);
    assert.equal(download.suggestedFilename(), name);
    assert.deepEqual(be.state.exports, [], 'no workspace read');
    assert.equal(await ui.page.locator('[data-file-problem]').count(), 0);
  } finally {
    await ui.close();
  }
});

test('G1b: the docs folder comes with the run, so it is set while the runs list has not loaded the run yet (service principal home, UUID path)', async () => {
  const sp = '/Workspace/Users/24987b09-1027-4afe-8aef-1f6c66d07383/inspire_output';
  const be = backend([]);
  const mount = (app) => { app.get('/api/inspire/results', (_req, res) => res.json({ results: REVIEW_RESULTS, found: true, generation_path: sp })); be.mount(app); };
  const sessions = REVIEW_SESSIONS.map((s) => ({ ...s, generation_path: '', widget_values: { generation_path: '' } }));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount });
  try {
    const panel = await generateOnly(ui.page, 'pdf');
    const name = await panel.locator('[data-doc-file]').first().getAttribute('data-doc-file');
    await poll(() => be.state.saves.some((x) => x.name === name), 'the file is saved');
    assert.ok(be.state.saves.every((x) => x.folder === sp || x.folder.startsWith(`${sp}/`)), `folders: ${JSON.stringify(be.state.saves.map((x) => x.folder))}`);
  } finally {
    await ui.close();
  }
});

test('G2: a Documents PDF has View (modal iframe, same address) and Download (named)', async () => {
  const pdf = asset('Acme-dbx_inspire.pdf');
  const be = backend([pdf]);
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount: be.mount });
  const { page } = ui;
  try {
    await toDocuments(page);
    await page.getByText(pdf.name).first().waitFor({ timeout: 20000 });
    const row = page.locator(`[data-doc-file="${pdf.name}"]`).first();
    const before = page.url();
    await row.getByRole('button', { name: `View ${pdf.name}`, exact: true }).click();
    const viewer = page.locator('[data-doc-viewer]');
    await viewer.waitFor();
    assert.match(await viewer.locator('iframe').getAttribute('src'), /^blob:/);
    assert.equal(page.url(), before);
    assert.ok(be.state.exports.includes(pdf.path), 'the file came through the existing export route');
    await viewer.getByRole('button', { name: 'Close' }).first().click();
    await viewer.waitFor({ state: 'detached' });
    const [download] = await Promise.all([page.waitForEvent('download'), row.getByRole('button', { name: `Download ${pdf.name}`, exact: true }).click()]);
    assert.equal(download.suggestedFilename(), pdf.name);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('G3: a Documents PPTX View shows its slide titles in the App', async () => {
  const deck = asset('Acme_deck.pptx');
  const be = backend([deck]);
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount: be.mount });
  const { page } = ui;
  try {
    await toDocuments(page);
    await page.getByText(deck.name).first().waitFor({ timeout: 20000 });
    const before = page.url();
    await page.locator(`[data-doc-file="${deck.name}"]`).first().getByRole('button', { name: `View ${deck.name}`, exact: true }).click();
    const viewer = page.locator('[data-doc-viewer]');
    await viewer.waitFor();
    for (const t of SLIDES) await viewer.getByText(t).first().waitFor();
    assert.equal(await viewer.locator('iframe').count(), 0, 'a deck is not an iframe');
    assert.equal(page.url(), before);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-574/620 (docsinfo) G2: the View modal shows the PDF's first page drawn on a canvas with ink on it, not a blank white frame; the native viewer stays in the modal.
const inkPdf = () => { const d = new jsPDF(); d.setFontSize(28); d.text('Churn catalog', 20, 40); d.setFillColor(200, 30, 30); d.rect(20, 60, 120, 40, 'F'); return Buffer.from(d.output('arraybuffer')); };

test('G4: View on a PDF draws its first page with content (canvas, not an empty white frame)', async () => {
  const pdf = asset('Acme-dbx_inspire.pdf');
  const ink = inkPdf();
  const be = backend([pdf]);
  const mount = (app) => { app.get('/api/workspace/export', (_req, res) => res.type('application/pdf').send(ink)); be.mount(app); }; // the first route wins
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await toDocuments(page);
    await page.getByText(pdf.name).first().waitFor({ timeout: 20000 });
    await page.locator(`[data-doc-file="${pdf.name}"]`).first().getByRole('button', { name: `View ${pdf.name}`, exact: true }).click();
    const viewer = page.locator('[data-doc-viewer]');
    await viewer.waitFor();
    const canvas = viewer.locator('canvas[data-pdf-page="1"]');
    await canvas.waitFor({ timeout: 30000 });
    let dark = 0;
    await poll(async () => {
      dark = await canvas.evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200 || d[i + 1] < 200) n += 1; return n; });
      return dark > 200;
    }, 'the first page has ink on it', 30000);
    assert.ok(dark > 200, `the first page is not blank (${dark} inked pixels)`);
    assert.equal(await viewer.locator('details[data-pdf-native] iframe').count(), 1, 'the browser viewer stays one click away');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-574/620 (docsinfo) G1: Overview > Documents offers the infographic for all use cases and for one; each download is a valid SVG with icon and diagram shapes.
test('G5: the Documents panel downloads the infographic of all use cases and of one use case as a valid SVG', async () => {
  const be = backend([]);
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount: be.mount });
  const { page } = ui;
  const check = async (download) => {
    assert.match(download.suggestedFilename(), /\.svg$/);
    const svg = fs.readFileSync(await download.path(), 'utf8');
    const out = await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      return { error: !!doc.querySelector('parsererror'), root: doc.documentElement.nodeName, shapes: doc.querySelectorAll('path, circle, rect, polygon, line, ellipse').length, text: doc.querySelectorAll('text').length };
    }, svg);
    assert.deepEqual([out.error, out.root], [false, 'svg'], 'well-formed SVG');
    assert.ok(out.shapes >= 5 && out.text >= 1, `the picture has shapes (${out.shapes}) and words (${out.text})`);
  };
  try {
    await toDocuments(page);
    const box = page.locator('[data-overview-infographic]');
    await box.waitFor({ timeout: 20000 });
    const [all] = await Promise.all([page.waitForEvent('download'), box.locator('[data-infographic="all"]').click()]);
    await check(all);
    assert.equal(await box.locator('[data-infographic="one"]').isDisabled(), true, 'one use case needs a pick');
    await box.locator('[data-infographic-pick]').selectOption({ index: 1 });
    const [one] = await Promise.all([page.waitForEvent('download'), box.locator('[data-infographic="one"]').click()]);
    await check(one);
    assert.notEqual(one.suggestedFilename(), all.suggestedFilename());
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
