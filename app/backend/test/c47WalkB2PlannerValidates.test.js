// REQ-C47-WALK-B2: what the run planner emits must pass the launch validator (run_plan.schema.json) with 0 errors,
// including a subdomain or domain cut into chunks (the chunk label "(part 1 of 3)" is for the screen, not for the plan).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { validatePlan } = require('../lib/runPlans');

const planner = () => import(pathToFileURL(path.join(__dirname, '../../frontend/src/lib/runPlanner.js')).href);
const range = (a, b) => Array.from({ length: b - a }, (_, i) => `c.s.t${a + i}`);
const plansOf = async (domains) => { const { planRuns, toPlanObjects } = await planner(); return toPlanObjects(planRuns({ hubs: [], domains }), { sessionId: 's1', runType: 'Discover', plannedAt: '2026-12-01T00:00:00Z' }); };

test('REQ-C47-WALK-B2: a subdomain over the split size yields plans with 0 validator errors', async () => {
  const plans = await plansOf([{ name: 'Sales', signal: 5, subdomains: [{ name: 'Retail Sales', tables: range(0, 90) }, { name: 'Franchise Sales', tables: range(90, 100) }] }]);
  assert.ok(plans.length >= 3);
  for (const p of plans) assert.deepEqual(validatePlan(p), [], `plan ${p.plan_id} ${JSON.stringify(p.subdomains)}`);
});

test('REQ-C47-WALK-B2: a big domain without subdomains yields plans with 0 validator errors', async () => {
  const plans = await plansOf([{ name: 'Sales', signal: 5, tables: range(0, 90) }]);
  for (const p of plans) assert.deepEqual(validatePlan(p), [], `plan ${p.plan_id} ${JSON.stringify(p.subdomains)}`);
});

test('REQ-C47-WALK-B2: a small domain still sends its subdomain names unchanged', async () => {
  const plans = await plansOf([{ name: 'Sales', signal: 5, subdomains: [{ name: 'Retail Sales', tables: range(0, 10) }] }]);
  assert.deepEqual(plans[0].subdomains, ['Retail Sales']);
  assert.deepEqual(validatePlan(plans[0]), []);
});
