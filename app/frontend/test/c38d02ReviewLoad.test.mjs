import test from 'node:test';
import assert from 'node:assert/strict';
import { openUi, closeBrowser } from './ui/uiSupport.mjs';
import { RESULTS } from './ui/implementFixtures.js';

test.after(async () => { await closeBrowser(); });

// C36-W8-01: Start > Open run waited for the full runs list (39 s) before the opened session's results were read.
test("C36-W8-01: opening a session id renders its Review once that session's results load, without waiting on the full run list", async () => {
  const ui = await openUi('results', {}, '', { mount: (app) => {
    app.get('/api/inspire/sessions', () => { /* never answers */ });
    app.get('/api/inspire/results', (_req, res) => res.json({ results: RESULTS, found: true }));
  } });
  try {
    await ui.page.getByText('Predict churn').first().waitFor({ timeout: 10000 });
  } finally { await ui.close(); }
});

test('REQ-1539: opening a session reads its use cases beside its results, not after them', async () => {
  let asked = null;
  const usecasesAsked = new Promise((resolve) => { asked = resolve; });
  const ui = await openUi('results', {}, '', { mount: (app) => {
    app.get('/api/inspire/usecases', (_req, res) => { asked(); res.json({ usecases: [] }); });
    app.get('/api/inspire/results', async (_req, res) => {
      const first = await Promise.race([usecasesAsked.then(() => true), new Promise((r) => setTimeout(() => r(false), 4000))]);
      if (first) res.json({ results: RESULTS, found: true });
    });
  } });
  try {
    await ui.page.getByText('Predict churn').first().waitFor({ timeout: 10000 });
  } finally { await ui.close(); }
});

test('REQ-1539: an opened session reads the run list and the portfolio only after its own results and use cases', async () => {
  const early = [];
  let answered = false;
  const ui = await openUi('results', {}, '', { mount: (app) => {
    app.use((req, _res, next) => { if (!answered && /^\/api\/inspire\/(sessions|portfolio)\b/.test(req.path)) early.push(req.path); next(); });
    app.get('/api/inspire/results', (_req, res) => setTimeout(() => { answered = true; res.json({ results: RESULTS, found: true }); }, 1500));
  } });
  try {
    await ui.page.getByText('Predict churn').first().waitFor({ timeout: 10000 });
    assert.deepEqual(early, []);
  } finally { await ui.close(); }
});
