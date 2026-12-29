import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { MATCH_DONE, MATCH_INPUTS } from './c33WizFixtures.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

test('REQ-766: the Results page of a Match run lists exactly the use cases the person passed, by their own names, in the order passed', async () => {
  const shuffled = { ...MATCH_DONE, reports: [...MATCH_DONE.reports].reverse() };
  const ui = await openUi('results', { ...REVIEW_STATE, matchResult: shuffled }, '', {
    mount: (app) => { app.post('/api/inspire/match/accept', (_req, res) => res.json({ session_id: '42', run_id: 89 })); },
  });
  try {
    const reports = ui.page.locator('[data-match-report]');
    await reports.first().waitFor({ timeout: 20000 });
    const names = await reports.locator('h3').allInnerTexts();
    assert.deepEqual(names.map((n) => n.trim()), MATCH_INPUTS.map((i) => i.name));
    assert.deepEqual(await reports.evaluateAll((els) => els.map((el) => el.getAttribute('data-match-report'))), MATCH_INPUTS.map((i) => String(i.input_no)));
  } finally { await ui.close(); }
});
