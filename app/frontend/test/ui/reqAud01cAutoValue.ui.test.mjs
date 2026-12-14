// REQ-AUD-01c: value is calculated while the run generates. On the Monitor, each use case that lands with no saved value gets a case-plan request and a saved answer;
// one that already has a saved value is not queued again, and reopening the page after some values were saved queues only the rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { PLAN } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const MINUTE = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const row = (no, name) => ({ No: no, Name: name, 'Business Domain': 'Customer', 'Tables Involved': 'main.sales.orders' });
const ROWS = [row('N01-U01', 'Predict customer churn'), row('N01-U02', 'Score upsell offers'), row('N01-U03', 'Segment shoppers')];
const steps = [{ step_id: '1', session_id: '42', stage_name: 'Use Case Generation', step_name: 'Generate', sub_step_name: '', status: 'started', message: '', progress_increment: 5,
  last_updated: ago(MINUTE), result_json: { rows: ROWS } }];
const YEARLY = { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, total: { unit: 'USD', amount: 500000 }, entries: [{ kind: 'money', unit: 'USD', amount: 500000 }] };
const SAVED = { version: 1, saved_at: '2026-11-20T10:00:00Z', answers: { shape: 2, calculated: true }, yearly: YEARLY };

const mountMonitor = ({ saved, plans, puts }) => (app) => {
  app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', create_at: ago(30 * MINUTE), completed_percent: 40, completed_on: null,
    last_updated: ago(MINUTE), processing_status: 'processing', mayEdit: true } })); // the backend always answers mayEdit
  app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: saved }));
  app.post('/api/inspire/value/case-plan', (req, res) => { plans.push(req.body); res.json({ plan: PLAN }); });
  app.put('/api/inspire/value/answers', (req, res) => { puts.push(req.body); res.json({ version: 1, yearly: YEARLY, answers: req.body.answers }); });
};

async function run(saved) {
  const plans = []; const puts = [];
  const ui = await openUi('monitor', {}, '&run=none', { mount: mountMonitor({ saved, plans, puts }) });
  try {
    await ui.page.locator('[data-live-use-case]').first().waitFor({ timeout: 25000 });
    const want = 3 - Object.keys(saved).length;
    for (let i = 0; i < 100 && puts.length < want; i += 1) await ui.page.waitForTimeout(200);
    await ui.page.waitForTimeout(1500); // a use case that was wrongly queued would have been asked by now
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
  return { plans, puts };
}
const ids = (list) => list.map((b) => b.use_case_id).sort();

test('on the Monitor, use cases that land with no saved value each get a case-plan request and a saved answer; one with a saved value is not queued', async () => {
  const { plans, puts } = await run({ 'N01-U02': SAVED });
  assert.deepEqual(ids(plans), ['N01-U01', 'N01-U03']);
  assert.deepEqual(ids(puts), ['N01-U01', 'N01-U03']);
});

test('reopening the Monitor after some values were saved queues only the remaining use case', async () => {
  const { plans, puts } = await run({ 'N01-U01': SAVED, 'N01-U02': SAVED });
  assert.deepEqual(ids(plans), ['N01-U03']);
  assert.deepEqual(ids(puts), ['N01-U03']);
});
