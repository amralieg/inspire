import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const USE_CASES = [{ id: 'N01-U01', name: 'Predict churn', business_domain: 'Sales' }, { id: 'N01-U02', name: 'Forecast demand', business_domain: 'Sales' }];
const mountWith = (useCases) => (app) => {
  app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme', processing_status: 'running', completed_percent: 40, widget_values: { business: 'Acme' } } }));
  app.get('/api/inspire/steps', (_req, res) => res.json({ steps: useCases.length
    ? [{ step_id: 1, step_name: 'Generate use cases', status: 'completed', result_json: { prompt_name: 'USE_CASE_GEN_PROMPT', use_cases: useCases } }] : [] }));
};

async function monitor({ useCases, consultant = true }) {
  const ui = await openUi('monitor', {}, '', { mount: mountWith(useCases) });
  if (!consultant) {
    await ui.page.evaluate(() => localStorage.setItem('inspire_value_enabled', 'false'));
    await ui.page.reload();
  }
  await ui.page.getByRole('heading', { name: 'Monitor', exact: true, level: 1 }).waitFor({ timeout: 15000 });
  return ui;
}

test('REQ-481: the Monitor page renders the estimated-value disclaimer once, above the effort-saved box, when that box shows', async () => {
  const ui = await monitor({ useCases: USE_CASES });
  try {
    const box = ui.page.locator('[data-consultant-saved]');
    await box.waitFor({ timeout: 15000 });
    assert.equal(await ui.page.locator('[data-value-disclaimer]').count(), 1, 'the disclaimer shows once');
    const order = await ui.page.evaluate(() => {
      const d = document.querySelector('[data-value-disclaimer]');
      const b = document.querySelector('[data-consultant-saved]');
      return Boolean(d.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    assert.ok(order, 'the disclaimer sits above the box');
  } finally {
    await ui.close();
  }
});

test('REQ-481: the Monitor page shows no disclaimer when the effort-saved box is off or no use case has arrived', async () => {
  const off = await monitor({ useCases: USE_CASES, consultant: false });
  try {
    assert.equal(await off.page.locator('[data-consultant-saved]').count(), 0, 'box off');
    assert.equal(await off.page.locator('[data-value-disclaimer]').count(), 0, 'no disclaimer without a value box');
  } finally {
    await off.close();
  }
  const none = await monitor({ useCases: [] });
  try {
    assert.equal(await none.page.locator('[data-consultant-saved]').count(), 0, 'no use case, no box');
    assert.equal(await none.page.locator('[data-value-disclaimer]').count(), 0, 'no disclaimer without a value box');
  } finally {
    await none.close();
  }
});
