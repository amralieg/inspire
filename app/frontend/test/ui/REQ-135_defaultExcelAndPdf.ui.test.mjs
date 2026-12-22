import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toDocuments } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const ROOT = `${GENERATED}/acme`;
const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const PDF = { name: 'Acme_strategy.pdf', path: `${ROOT}/Acme_strategy.pdf`, is_directory: false, file_size: 90000 };
const XLSX = { name: 'Acme_use_cases.xlsx', path: `${ROOT}/Acme_use_cases.xlsx`, is_directory: false, file_size: 40000 };
const MD = { name: 'Acme_catalog.md', path: `${ROOT}/Acme_catalog.md`, is_directory: false, file_size: 4000 };
const NAMES = ['Predict churn', 'Score upsell', 'Segment shoppers'];

function backend(files) {
  const calls = { saves: [], lists: 0 };
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/workspace/list', (req, res) => { calls.lists += 1; res.json({ files: /\/inspire_out\/acme\/?$/.test(String(req.query.path || '')) ? files : [] }); });
    app.post('/api/inspire/docs/save', (req, res) => { calls.saves.push(req.body); res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }); });
  };
  return { calls, mount };
}
const openRun = (be) => openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount: be.mount });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (check, what, timeout = 45000) => { const end = Date.now() + timeout; while (!check()) { if (Date.now() > end) throw new Error(`timed out: ${what}`); await pause(100); } };

test('a finished run with neither listed gets both the strategy PDF and the use case Excel, each saved once', async () => {
  const be = backend([MD]);
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    await waitFor(() => be.calls.saves.length >= 2, 'both default documents are saved');
    await pause(2000);
    const byExt = (ext) => be.calls.saves.filter((s) => s.name.endsWith(ext));
    assert.equal(byExt('.pdf').length, 1, 'one strategy PDF');
    assert.equal(byExt('.xlsx').length, 1, 'one use case Excel');
    assert.equal(be.calls.saves.length, 2);
    const [xlsx] = byExt('.xlsx');
    assert.match(xlsx.name, /_use_cases\.xlsx$/);
    assert.equal(xlsx.folder, ROOT, 'saved at the run root, next to the PDF');
    const bytes = Buffer.from(xlsx.content_base64, 'base64');
    assert.equal(bytes.subarray(0, 2).toString(), 'PK', 'a real xlsx workbook');
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(bytes);
    const text = (await Promise.all(Object.keys(zip.files).filter((n) => /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(n)).map((n) => zip.file(n).async('string')))).join('\n');
    for (const n of NAMES) assert.ok(text.includes(n), `${n} is in the Excel`);
    assert.equal(Buffer.from(byExt('.pdf')[0].content_base64, 'base64').subarray(0, 4).toString(), '%PDF');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('only the Excel is missing: the Excel is saved and the listed PDF is not made again', async () => {
  const be = backend([PDF]);
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    await waitFor(() => be.calls.saves.length >= 1, 'the Excel is saved');
    await pause(3000);
    assert.deepEqual(be.calls.saves.map((s) => s.name.split('.').pop()), ['xlsx']);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('both already listed: nothing is saved (must-keep)', async () => {
  const be = backend([PDF, XLSX]);
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    await waitFor(() => be.calls.lists >= 1, 'the run folder is listed');
    await pause(4000);
    assert.equal(be.calls.saves.length, 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
