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
