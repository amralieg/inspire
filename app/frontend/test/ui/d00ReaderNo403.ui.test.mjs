// D00-5b (RC7W-W2-03, RC7W-W5-06): Results makes no owners-only call (value/answers PUT, docs/save POST) for a person whose session row says mayEdit false.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { DEFAULTS, PLAN } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const sessionsWith = (mayEdit) => REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English', mayEdit } : s));

function backend() {
  const calls = { puts: [], saves: [] };
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
    app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
    app.post('/api/inspire/value/case-plan', (req, res) => res.json({ plan: { ...PLAN, use_case_id: req.body.use_case_id, basis: 'use_case' } }));
    app.put('/api/inspire/value/answers', (req, res) => { calls.puts.push(req.body); res.json({ version: 1, answers: req.body.answers, yearly: null, disclaimer: 'x' }); });
    app.post('/api/inspire/docs/save', (req, res) => { calls.saves.push(req.body); res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }); });
  };
  return { calls, mount };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(mayEdit) {
  const be = backend();
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: sessionsWith(mayEdit), results: REVIEW_RESULTS }, '', { mount: be.mount });
  return { be, ui };
}

test('a reader (mayEdit false): no value/answers PUT and no docs/save POST', async () => {
  const { be, ui } = await open(false);
  try { await wait(8000); assert.deepEqual([be.calls.puts.length, be.calls.saves.length], [0, 0]); } finally { await ui.close?.(); }
});

// C74-REVIEW-PUT-ONLOAD: a row that does not say mayEdit (not answered yet) is not a yes: opening Review writes nothing.
test('a session row with no mayEdit answer: no value/answers PUT on load (C74-REVIEW-PUT-ONLOAD)', async () => {
  const { be, ui } = await open(undefined);
  try { await wait(8000); assert.equal(be.calls.puts.length, 0); } finally { await ui.close?.(); }
});

test('the launcher (mayEdit true): the auto-value PUT still happens', async () => {
  const { be, ui } = await open(true);
  try {
    const end = Date.now() + 30000;
    while (!be.calls.puts.length && Date.now() < end) await wait(100);
    assert.ok(be.calls.puts.length > 0, 'auto-value saved at least one use case');
  } finally { await ui.close?.(); }
});
