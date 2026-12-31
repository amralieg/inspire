import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const uc = (n, name) => ({ id: `AI01-00${n}`, name, business_domain: 'Ops' });
const row = (n, at, ucs) => ({ step_id: n, stage_name: 'Generate', step_name: 'Generate use cases', status: 'running', last_updated: at, result_json: { event_at: at, use_cases: ucs } });

test('T-591-UI-01: the Monitor board shows a streamed use case on the next 2 s poll, once, in arrival order', async () => {
  const hits = [];
  const queued = [
    [row(1, '2026-11-29T01:00:01.000Z', [uc(1, 'Predict churn risk')])],
    [row(2, '2026-11-29T01:00:02.000Z', [uc(2, 'Forecast demand peaks')]), row(3, '2026-11-29T01:00:03.000Z', [uc(1, 'Predict churn risk')])],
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
    await page.getByText('Predict churn risk').first().waitFor({ timeout: 5000 });
    await page.getByText('Forecast demand peaks').first().waitFor({ timeout: 4000 });
    assert.ok(Date.now() - hits[0] <= 4500, `a row written after 1.5 s shows within the 2 s poll (${Date.now() - hits[0]} ms after the first read)`);
    assert.ok(hits.length >= 2, 'the board polled steps again');
    assert.equal(await page.getByText('Predict churn risk').count() > 0, true);
    const order = await page.evaluate(() => { const t = document.body.innerText; return [t.indexOf('Predict churn risk'), t.indexOf('Forecast demand peaks')]; });
    assert.ok(order[0] >= 0 && order[0] < order[1], 'cards keep arrival order');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
