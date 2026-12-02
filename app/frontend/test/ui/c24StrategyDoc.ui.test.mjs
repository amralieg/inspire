// C24 (RC7-B-13, REQ-121): a finished run always gets one strategy PDF, built by the App when Results opens and no strategy PDF is listed.
// Every use case of the run, grouped by business domain (as Review), saved once through the docs save route.
// There is no button and no agent writer (the FX-116 guards stay as they are).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi, toDocuments, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const ROOT = `${GENERATED}/acme`;
const sessionsWith = (extra = {}) => REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English', ...extra } : s));
const STRATEGY = { name: 'Acme_strategy.pdf', path: `${ROOT}/Acme_strategy.pdf`, is_directory: false, file_size: 90000, modified_at: Date.UTC(2026, 10, 24) };
const OTHER = { name: 'Acme_use_cases.xlsx', path: `${ROOT}/Acme_use_cases.xlsx`, is_directory: false, file_size: 40000 };
const NAMES = ['Predict churn', 'Score upsell', 'Segment shoppers', 'Price elasticity', 'Forecast stock', 'Spot late suppliers'];
const OBJECTIVES = ['Keep customers', 'Sell more'];
const rowsOf = (results) => results.domains.flatMap((d) => d.use_cases);

function backend({ files = [OTHER], failSave = false } = {}) {
  const calls = { saves: [], lists: 0, failSave };
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/workspace/list', (req, res) => { calls.lists += 1; res.json({ files: /\/inspire_out\/acme\/?$/.test(String(req.query.path || '')) ? files : [] }); });
    app.post('/api/inspire/docs/save', (req, res) => {
      calls.saves.push(req.body);
      if (calls.failSave) { res.status(502).json({ error: 'The file could not be saved (HTTP 500).' }); return; }
      res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 });
    });
  };
  return { calls, mount };
}
const openRun = (be, { results = REVIEW_RESULTS, session = {} } = {}) => openUi('results', { ...REVIEW_STATE, sessions: sessionsWith(session), results }, '', { mount: be.mount });
const settle = async (page, calls, ms = 3000) => { await toDocuments(page); const end = Date.now() + 15000; while (calls.lists < 1 && Date.now() < end) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, ms)); };
const waitFor = async (check, what, timeout = 30000) => { const end = Date.now() + timeout; while (!check()) { if (Date.now() > end) throw new Error(`timed out: ${what}`); await new Promise((r) => setTimeout(r, 100)); } };

test('(1) a finished run with no strategy PDF listed: exactly one save, a strategy .pdf with every use case and the domain headings', async () => {
  const be = backend();
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    await waitFor(() => be.calls.saves.length > 0, 'the strategy document is saved');
    await new Promise((r) => setTimeout(r, 2000));
    assert.equal(be.calls.saves.length, 1, 'one save call');
    const [save] = be.calls.saves;
    assert.match(save.name, /strategy.*\.pdf$/i);
    assert.equal(save.folder, ROOT, 'saved at the run root, next to the other docs');
    assert.equal(Buffer.from(save.content_base64, 'base64').subarray(0, 4).toString(), '%PDF');
    assert.ok(!save.use_case_ids || save.use_case_ids.length === 0, 'it does not mark use cases as documented');
    // The PDF pages are pictures, so the words are checked on the pages the module draws for the same run.
    const { strategyPagesSvg } = await import('../../src/lib/strategyDoc.js');
    const useCases = rowsOf(REVIEW_RESULTS);
    const svg = strategyPagesSvg({ businessName: 'Acme', useCases, values: {}, summary: [], foundations: REVIEW_RESULTS.foundations }).join('\n');
    for (const n of NAMES) assert.ok(svg.includes(n), `${n} is in the document`);
    for (const dom of new Set(useCases.map((u) => u['Business Domain'] || u.Domain || u.domain).filter(Boolean))) assert.ok(svg.includes(dom), `domain heading ${dom}`);
    // RC3-W4b-02/03 (T-DOC-13): the use case ids were listed only on the Shared data foundations page, which is removed; no table name is printed.
    for (const t of ['s.orders', 's.customers', 's.stock', 'Orders and customers']) assert.ok(!svg.includes(t), `foundation ${t} is not in the strategy document`);
    assert.ok(/Databricks AI/.test(svg) || !/Genie Code/.test(svg), 'the product wording rule holds');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('(2) a strategy PDF already listed: no save call', async () => {
  const be = backend({ files: [STRATEGY, OTHER] });
  const ui = await openRun(be);
  try {
    await settle(ui.page, be.calls);
    assert.equal(be.calls.saves.length, 0);
    // RC5-STR-01 (T-STR-01): the Overview side panel is named Documents, and it lists the strategy PDF.
    await ui.page.getByRole('button', { name: 'Documents', exact: true }).click();
    await ui.page.getByText('Acme_strategy.pdf').first().waitFor({ timeout: 10000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('(3) opening Assets twice and re-rendering still saves once', async () => {
  const be = backend();
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    await waitFor(() => be.calls.saves.length > 0, 'the first save');
    await toView(ui.page, 'Use cases');
    await toDocuments(ui.page);
    await ui.page.setViewportSize({ width: 1100, height: 800 });
    await new Promise((r) => setTimeout(r, 3000));
    assert.equal(be.calls.saves.length, 1);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('(4) a failed run and a run with zero use cases: no save call', async () => {
  const failed = backend();
  const a = await openRun(failed, { session: { processing_status: 'failed' } });
  try { await settle(a.page, failed.calls); assert.equal(failed.calls.saves.length, 0, 'failed run'); } finally { await a.ui?.close?.(); await a.close(); }
  const none = backend();
  const b = await openRun(none, { results: { ...REVIEW_RESULTS, domains: [] } });
  try { await settle(b.page, none.calls); assert.equal(none.calls.saves.length, 0, 'zero use cases'); } finally { await b.close(); }
});

test('(5) a save that fails shows one Retry line and the page stays usable; Retry saves', async () => {
  const be = backend({ failSave: true });
  const ui = await openRun(be);
  try {
    await toDocuments(ui.page);
    const line = ui.page.locator('[data-strategy-doc-failed]');
    await line.waitFor({ timeout: 30000 });
    assert.equal(await line.count(), 1, 'one line');
    const retry = line.getByRole('button', { name: 'Retry' });
    assert.equal(await retry.count(), 1);
    await toView(ui.page, 'Use cases');
    assert.ok(await ui.page.getByRole('region', { name: 'Use case list' }).isVisible(), 'the page is usable');
    await toDocuments(ui.page);
    be.calls.failSave = false;
    const before = be.calls.saves.length;
    await retry.click();
    await waitFor(() => be.calls.saves.length > before, 'Retry saves again');
    await line.waitFor({ state: 'detached', timeout: 15000 });
    assert.deepEqual(ui.pageErrors.filter((e) => !/502/.test(String(e))), []);
  } finally { await ui.close(); }
});

test('(6) the note that said a run no longer writes a strategy document is gone', () => {
  const src = fs.readFileSync(new URL('../../src/components/results/ResultsOverview.jsx', import.meta.url), 'utf8');
  assert.ok(!/no longer writes one/i.test(src));
});

// RC11D-C2-03: the PDF takes its domains from the same source as Review (the use cases' own domains, not strategy objectives), is built only
// after the run's value read came back (a build before it saved "Total value per year: $0"), and prints no "?" for a character it cannot encode.
test('(7) the strategy PDF has the domains of Review, waits for the value read, and writes no "?" for a direction arrow', async () => {
  const { strategyPagesSvg } = await import('../../src/lib/strategyDoc.js');
  const { agentPdfSvgs } = await import('../../src/lib/docgen/agentPdf.js');
  const { winAnsi } = await import('../../src/lib/docgen/pdfDoc.js');
  const useCases = rowsOf(REVIEW_RESULTS);
  const openers = (pages) => [...pages.join('').matchAll(/id="domain-\d+"/g)].length;
  const args = { businessName: 'Acme', useCases, values: {}, summary: [], foundations: REVIEW_RESULTS.foundations };
  assert.equal(openers(strategyPagesSvg(args)), openers(agentPdfSvgs(args)), 'the same domains as the Review grouping');
  assert.equal(winAnsi('Total Revenue (\u2191 currency) \u2193').text.includes('?'), false, 'an arrow is never written as "?"');
  let release = () => {};
  const held = new Promise((r) => { release = r; });
  const be = backend();
  const mount = (app) => { app.get('/api/inspire/value/totals', async (_req, res) => { await held; res.json({ run: { totals: [], n: 6, n_calculated: 0, n_estimated: 6, n_none: 0, by_verb: [] }, use_cases: {} }); }); be.mount(app); };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: sessionsWith(), results: REVIEW_RESULTS }, '', { mount });
  try {
    await toDocuments(ui.page);
    await new Promise((r) => setTimeout(r, 4000));
    assert.equal(be.calls.saves.length, 0, 'no save while the value read is pending');
    release();
    await waitFor(() => be.calls.saves.length > 0, 'the strategy document is saved once the values are in');
  } finally { release(); await ui.close(); }
});

test('(8) REQ-621: another run\'s docs_<id> folder, loaded or not, never holds back this run\'s strategy PDF', async () => {
  const { strategyDocNeeded } = await import('../../src/lib/strategyDoc.js');
  const dir = (id) => ({ name: `docs_${id}`, path: `${ROOT}/docs_${id}`, is_directory: true });
  const session = { ...REVIEW_SESSIONS[0], status: 'finished', session_id: '222' };
  const args = { session, useCases: rowsOf(REVIEW_RESULTS), rootFiles: [OTHER, dir(111), dir(222)] };
  assert.equal(strategyDocNeeded({ ...args, tree: { [`${ROOT}/docs_222`]: { files: [], loading: false } } }), true, 'the other run\'s unloaded folder is ignored');
  assert.equal(strategyDocNeeded({ ...args, tree: { [`${ROOT}/docs_222`]: { files: [], loading: true } } }), false, 'this run\'s own folder must be loaded first');
});
