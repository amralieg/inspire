// REQ-766 (spec_2): no detail of the typed input is lost between the text and the accepted use case list.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const planner = () => import(pathToFileURL(path.join(__dirname, '../../frontend/src/lib/runPlanner.js')).href);

test('REQ-766: every input phrase is on a use case or listed as not used', async () => {
  const { planRuns, toPlanObjects } = await planner();
  const phrases = ['Predict late deliveries', 'Flag repeat refunds', 'Send a weekly digest', 'main.sales.orders', 'by the ops lead'];
  const out = planRuns({
    runType: 'Match',
    domains: [{ name: 'Sales', tables: ['main.sales.orders', 'main.sales.refunds'] }],
    tables: ['main.sales.orders', 'main.sales.refunds'],
    userUseCases: [
      { ref: '1', text: 'Predict late deliveries', tables: ['main.sales.orders'] },
      { ref: '2', text: 'Flag repeat refunds', tables: ['main.sales.refunds'] },
      { ref: '3', text: 'Send a weekly digest', tables: [] },
    ],
    phrases,
  });
  const cases = out.runs.flatMap((r) => r.useCases).concat(out.unmapped);
  assert.equal(cases.length, 3);
  assert.ok(cases.find((u) => u.ref === '1').details.includes('main.sales.orders'));
  assert.deepEqual(out.notUsed, ['by the ops lead']);
  const covered = new Set(cases.flatMap((u) => u.details));
  assert.equal(phrases.filter((p) => !covered.has(p) && !out.notUsed.includes(p)).length, 0);
  const sent = toPlanObjects(out, { sessionId: 's1', plannedAt: 'now' }).flatMap((p) => p.user_use_cases || []);
  assert.ok(sent.find((u) => u.ref === '1').details.includes('main.sales.orders'));
});
