// GR-4 (REQ-632): Amr (2 Dec): "add download Catalog (Excel), Stragetgy (PDF/PPTX) at the run level".
// Each Runs page row and the Review run header carry one Download menu with three items: Catalog · Excel, Strategy · PDF, Strategy · PowerPoint.
// One click makes the whole-run file from every use case of the run (the existing generateDocs path, defaultDocOptions, layout one); no wizard opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import JSZip from 'jszip';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { RESULTS } from './implementFixtures.js';
import { REVIEW_STATE } from './reviewFixtures.js';
import { displayId } from '../../../shared/useCaseId.mjs';

const readXlsx = createRequire(import.meta.url)('read-excel-file/node');

test.after(closeBrowser);

const KINDS = ['xlsx', 'pdf', 'pptx'];
// A run with three use cases over two domains, taken from the shared Review fixture.
const pick = (ids) => RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.filter((uc) => ids.includes(uc.No)) })).filter((d) => d.use_cases.length);
const THREE = ['N01-U01', 'N01-U02', 'N02-U01'];
const RESULTS3 = { ...REVIEW_STATE.results, domains: pick(THREE) };
const SHOWN = THREE.map(displayId);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const run = (sid, name, i) => ({
  session_id: sid, business_name: name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  last_updated: ago(60000 * (i + 1)), business_runs: 1, business_rank: 1,
  usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 2, unread: {}, avg_inspire_score: 7.2, preview_use_cases: [], use_case_titles: [] },
});
const SESSIONS = [run('81', 'Alpha Bakery', 0), run('82', 'Beta Foods', 1)];
const RUNS_STATE = {
  sessions: SESSIONS, results: RESULTS3,
  portfolioRuns: [{ runs: '2', businesses: '2' }],
  portfolioUseCases: SESSIONS.map((s) => ({ sid: s.session_id, is_total: '0', use_cases: '3', domains: '2', subdomains: '2', best_of_best: '0' })),
  portfolioMvps: [],
};

// The run's use cases are read only when an item is clicked; every save and translate call is answered so a file can be made.
function mounts() {
  const reads = [];
  const mount = (app) => {
    app.get('/api/inspire/results', (req, res) => { reads.push(String(req.query.session_id || '')); res.json({ results: RESULTS3, found: true }); });
    app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }));
    app.post('/api/inspire/docs/translate', (req, res) => res.json({ language: req.body.language, texts: req.body.texts }));
    app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
  };
  return { reads, mount };
}

const menuKinds = async (menu) => {
  await menu.getByRole('button', { name: /Download/ }).first().click();
  const items = menu.locator('[data-run-download-kind]');
  await items.first().waitFor({ timeout: 5000 });
  return items.evaluateAll((els) => els.map((el) => el.getAttribute('data-run-download-kind')));
};

// Click one item and return the one file the browser downloads (name and bytes); no dialog may open on the way.
async function downloadOne(page, menu, kind) {
  const files = [];
  page.on('download', (d) => files.push(d));
  assert.equal(await menu.count(), 1, `the Download menu is there to pick ${kind}`);
  await menu.getByRole('button', { name: /Download/ }).first().click();
  await menu.locator(`[data-run-download-kind="${kind}"]`).click();
  const end = Date.now() + 90000;
  while (!files.length && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(files.length, 1, `one ${kind} file is downloaded`);
  assert.equal(await page.locator('[role="dialog"]').count(), 0, `no dialog opens for ${kind}`);
  const name = files[0].suggestedFilename();
  return { name, bytes: fs.readFileSync(await files[0].path()) };
}

async function openRuns() {
  const m = mounts();
  const ui = await openUi('choose', RUNS_STATE, '', { mount: m.mount });
  await ui.page.locator('[data-run="82"]').waitFor({ timeout: 20000 });
  return { ui, reads: m.reads };
}

test('GR-4 1: every run on the Runs page offers Download with exactly Catalog Excel, Strategy PDF and Strategy PowerPoint', async () => {
  const { ui, reads } = await openRuns();
  try {
    for (const s of SESSIONS) {
      const menu = ui.page.locator(`[data-run="${s.session_id}"] [data-run-download]`);
      assert.equal(await menu.count(), 1, `run ${s.session_id} has one Download menu`);
      assert.deepEqual(await menuKinds(menu), KINDS, `run ${s.session_id} offers exactly xlsx, pdf, pptx`);
      await ui.page.keyboard.press('Escape');
    }
    assert.deepEqual(reads, [], 'the Runs page does not read any run use cases before a download is clicked');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('GR-4 1: the Review run header offers the same Download menu with exactly three items', async () => {
  const { mount } = mounts();
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS3 }, '', { mount });
  try {
    await ui.page.locator('[data-run-box]').waitFor({ timeout: 20000 });
    const menu = ui.page.locator('[data-run-box] [data-run-download]');
    assert.equal(await menu.count(), 1, 'the run header has one Download menu');
    assert.deepEqual(await menuKinds(menu), KINDS);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// RC11K5-K12-01: with the use case side panel open the header button sits near the left edge; the open menu must stay inside the window.
test('GR-4 1: the Review Download menu stays fully inside the window when its button sits near the left edge', async () => {
  const { mount } = mounts();
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS3 }, '', { mount });
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.locator('[data-run-box]').waitFor({ timeout: 20000 });
    await ui.page.evaluate(() => {
      const b = document.querySelector('[data-run-box] [data-run-download] button');
      document.querySelector('[data-run-box]').style.marginLeft = `${20 - b.getBoundingClientRect().left}px`;
    });
    const menu = ui.page.locator('[data-run-box] [data-run-download]');
    await menu.getByRole('button', { name: /Download/ }).first().click();
    await menu.locator('[role="menu"]').waitFor({ timeout: 5000 });
    const r = await menu.locator('[role="menu"]').evaluate((el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, vw: document.documentElement.clientWidth }; });
    assert.ok(r.left >= 0 && r.right <= r.vw, `the menu is inside the window: ${JSON.stringify(r)}`);
  } finally { await ui.close(); }
});

test('GR-4 2: Catalog Excel from a run row downloads one workbook whose Use cases sheet lists the 3 use cases of the run', async () => {
  const { ui, reads } = await openRuns();
  try {
    const { name, bytes } = await downloadOne(ui.page, ui.page.locator('[data-run="81"] [data-run-download]'), 'xlsx');
    assert.match(name, /\.xlsx$/);
    assert.deepEqual(reads, ['81'], 'the run use cases are read once, for the clicked run');
    const sheet = (await readXlsx(bytes)).find((s) => s.sheet === 'Use cases');
    assert.ok(sheet, 'the workbook has a Use cases sheet');
    assert.equal(sheet.data.length - 1, 3, 'three data rows under the header');
    assert.deepEqual(sheet.data.slice(1).map((r) => r[0]).sort(), [...SHOWN].sort(), 'one row per use case of the run');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('GR-4 2: Strategy PDF from a run row downloads one PDF that names every use case ID of the run', async () => {
  const { ui } = await openRuns();
  try {
    const { name, bytes } = await downloadOne(ui.page, ui.page.locator('[data-run="81"] [data-run-download]'), 'pdf');
    assert.match(name, /\.pdf$/);
    assert.equal(bytes.subarray(0, 5).toString('latin1'), '%PDF-', 'a PDF file');
    const text = bytes.toString('latin1');
    for (const id of SHOWN) assert.ok(text.includes(id), `the PDF names ${id}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('GR-4 2: Strategy PowerPoint from a run row downloads one deck with one slide per use case', async () => {
  const { ui } = await openRuns();
  try {
    const { name, bytes } = await downloadOne(ui.page, ui.page.locator('[data-run="81"] [data-run-download]'), 'pptx');
    assert.match(name, /\.pptx$/);
    const zip = await JSZip.loadAsync(bytes);
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    const keys = [];
    for (const f of slides) {
      const marker = /<p:cNvPr [^>]*name="(slide:(?:uc_info|uc_card):[^"]*)"/.exec(await zip.file(f).async('string'))?.[1];
      if (marker) keys.push(marker.split(':')[2]);
    }
    assert.deepEqual(keys.sort(), [...SHOWN].sort(), 'exactly one use case slide for each of the 3 use cases');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('GR-4 2: Catalog Excel from the Review run header downloads the same 3-row workbook without a dialog', async () => {
  const { mount } = mounts();
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS3 }, '', { mount });
  try {
    await ui.page.locator('[data-run-box]').waitFor({ timeout: 20000 });
    const { name, bytes } = await downloadOne(ui.page, ui.page.locator('[data-run-box] [data-run-download]'), 'xlsx');
    assert.match(name, /\.xlsx$/);
    const sheet = (await readXlsx(bytes)).find((s) => s.sheet === 'Use cases');
    assert.equal(sheet.data.length - 1, 3);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
