// REQ-444-contract: the Results page lists every run, as Start counts them: its /api/inspire/sessions read carries all=1 and the Runs list holds more than the first 20.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const full = (n) => ({ session_id: String(7000 + n), completed_percent: 100, business_name: `Biz ${n}`, widget_values: { business: `Biz ${n}` },
  create_at: '2026-11-19T10:00:00Z', last_updated: '2026-11-19T10:00:00Z', completed_on: '2026-11-19T10:00:00Z', business_runs: [1, 1] });

test('Results reads every run (all=1) and its Runs list counts runs beyond the first 20', async () => {
  const asked = [];
  const sessions = Array.from({ length: 25 }, (_, i) => full(i + 1));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions }, '', {
    mount: (app) => app.get('/api/inspire/sessions', (req, _res, next) => { asked.push(req.query.all); next(); }),
  });
  const { page } = ui;
  try {
    await until(() => asked.length >= 1, 'the runs are listed');
    await page.locator('[data-run-heading]').getByRole('button', { name: 'Change run' }).click();
    await page.getByRole('group', { name: 'Runs' }).getByText('Runs (25)').waitFor({ timeout: 15000 });
    assert.ok(asked.every((all) => all === '1'), `every runs read carries all=1, got ${JSON.stringify(asked)}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
