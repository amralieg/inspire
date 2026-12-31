import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const uc = (n, name) => ({ id: `AI01-00${n}`, name, business_domain: 'Ops' });
const row = (n, at, ucs) => ({ step_id: n, stage_name: 'Generate', step_name: 'Generate use cases', status: 'running', last_updated: at, result_json: { event_at: at, use_cases: ucs } });
const scoredRow = (n, at, name) => ({ step_id: n, stage_name: 'Score', step_name: 'Score use cases', status: 'running', last_updated: at, result_json: { event_at: at, scored_use_cases: [{ id: 'AI01-001', name, value: 'High', priority: 'P1' }] } });

test('T-591-UI-02: a repeated streamed use case is on the board exactly once and a later score lands on the same card', async () => {
  const hits = [];
  const queued = [
    [row(1, '2026-11-29T01:00:01.000Z', [uc(1, 'Predict churn risk')])],
    [row(1, '2026-11-29T01:00:01.000Z', [uc(1, 'Predict churn risk')]), row(2, '2026-11-29T01:00:02.000Z', [uc(2, 'Forecast demand peaks')]), row(3, '2026-11-29T01:00:03.000Z', [uc(1, 'Predict churn risk')]), scoredRow(4, '2026-11-29T01:00:04.000Z', 'Predict churn risk')],
  ];
  const mount = (app) => {
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'RUNNING' }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', completed_percent: 40, processing_status: 'running', completed_on: null } }));
    app.get('/api/inspire/steps', (_req, res) => {
      hits.push(Date.now());
      res.json({ steps: queued[Date.now() - hits[0] < 1500 ? 0 : 1] });
    });
  };
  const ui = await openUi('monitor', {}, '', { mount });
  const { page } = ui;
  try {
    await page.getByText('Forecast demand peaks').first().waitFor({ timeout: 9000 });
    await page.waitForTimeout(2500);
    assert.equal(await page.getByText('Predict churn risk').count(), 1, 'the repeated use case is one card');
    assert.equal(await page.getByText('Forecast demand peaks').count(), 1);
    const text = await page.evaluate(() => document.body.innerText);
    assert.match(text, /2 use cases so far/, 'two distinct cards were counted');
    assert.equal(text.split('P1').length - 1, 1, 'the scored priority lands once, on the same card');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
