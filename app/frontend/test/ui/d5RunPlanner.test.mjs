// d5 acceptance (REQ-587 W7, T-587-UI-07, T-587-UI-11 planner half): the pure run planner. Written first; the builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { DOMAINS, HUBS, USE_CASES } from './d5RunPlannerFixtures.mjs';

const load = () => import('../../src/lib/runPlanner.js').catch((err) => assert.fail(`src/lib/runPlanner.js is missing: ${err.message}`));
const { $schema, $id, ...SCHEMA } = JSON.parse(fs.readFileSync(new URL('../fixtures/d5_run_plan_schema.json', import.meta.url), 'utf8'));
const Ajv = createRequire(import.meta.url)('ajv'); // ajv 6 has no 2020-12 meta-schema; the keywords this schema uses are the same
const validate = new Ajv().compile(SCHEMA);
const input = (extra = {}) => ({ domains: DOMAINS, hubs: HUBS, ...extra });
const label = (r) => [r.domain, ...(r.subdomains || [])].join('/');

test('T-587-UI-07: one run per domain, a large domain splits by subdomain, a 38-table group is not cut', async () => {
  const { planRuns } = await load();
  const { runs } = planRuns(input());
  assert.equal(runs.length, 6);
  const by = Object.fromEntries(runs.map((r) => [label(r), r]));
  assert.deepEqual(Object.keys(by).sort(), ['Customers/Customer Service', 'Customers/Loyalty Program/Contact Preferences', 'Facilities', 'Finance', 'Inventory/Warehouse Stock/Store Stock', 'Orders'].sort());
  assert.equal(by['Inventory/Warehouse Stock/Store Stock'].coreTables.length, 38, 'below about 40 stays one run');
  assert.equal(by['Customers/Customer Service'].coreTables.length, 26);
  assert.equal(by['Customers/Loyalty Program/Contact Preferences'].coreTables.length, 26, 'a 4-table subdomain joins its neighbour, not a run of its own');
});

test('T-587-UI-07: hubs are context, never counted, never a subject', async () => {
  const { planRuns } = await load();
  const { runs } = planRuns(input());
  const orders = runs.find((r) => r.domain === 'Orders');
  assert.equal(orders.coreTables.length, 24, 'two hubs inside the Orders list are not counted');
  for (const r of runs) {
    for (const h of HUBS) assert.ok(!r.coreTables.includes(h), `${h} is not a core table of ${label(r)}`);
    assert.deepEqual([...r.contextTables].sort(), [...HUBS].sort(), 'every run carries all 4 hubs as context');
  }
});

// REQ-648 supersedes T-606-16 (Domains order, top 2 ticked): Review & start lists one run per domain ranked by business fit (signal), best first, all ticked.
test('T-648-02: runs are ranked by business fit (signal), best first, and every run is selected by default (REQ-830)', async () => {
  const { planRuns } = await load();
  const { runs } = planRuns(input());
  assert.deepEqual(runs.map(label), ['Orders', 'Customers/Customer Service', 'Finance', 'Inventory/Warehouse Stock/Store Stock', 'Customers/Loyalty Program/Contact Preferences', 'Facilities']);
  assert.deepEqual(runs.map((r) => r.order), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(runs.map((r) => r.selected), [true, true, true, true, true, true], 'every run is selected by default (REQ-830)');
  assert.equal(runs[0].signalText, 'late deliveries, returns');
});

test('T-587-UI-07: no run mixes domains; a domain under about 8 tables is offered for merge, not merged', async () => {
  const { planRuns, mergeDomains } = await load();
  const { runs, mergeOffers } = planRuns(input());
  for (const r of runs) assert.ok(!r.domain.includes('/') && r.coreTables.every((t) => !/^main\.(fin|fac)\./.test(t) || ['Finance', 'Facilities'].includes(r.domain)));
  assert.equal(mergeOffers.length, 1);
  assert.equal(mergeOffers[0].domain, 'Facilities');
  assert.ok(runs.some((r) => r.domain === 'Facilities'), 'the small domain still has its run until the user merges');
  const merged = planRuns(mergeDomains(input(), 'Facilities', 'Finance'));
  assert.equal(merged.runs.length, 5);
  assert.equal(merged.runs.find((r) => r.domain === 'Finance').coreTables.length, 30);
  assert.equal(merged.mergeOffers.length, 0);
});

test('T-587-UI-07: reorder and toggle keep the footer counts right (REQ-830: every run selected by default)', async () => {
  const { planRuns, reorderRuns, toggleRun, footerText, selectRecommended } = await load();
  const s = planRuns(input());
  assert.equal(footerText(s, 'Discover'), '6 Runs now, 0 Waits');
  const dragged = reorderRuns(s, 2, 0);
  assert.equal(label(dragged.runs[0]), 'Finance');
  assert.deepEqual(dragged.runs.map((r) => r.order), [1, 2, 3, 4, 5, 6]);
  assert.equal(footerText(dragged, 'Discover'), '6 Runs now, 0 Waits', 'selection stays with each run');
  const un = toggleRun(dragged, dragged.runs[0].id);
  assert.equal(footerText(un, 'Discover'), '5 Runs now, 1 Waits');
  const on = toggleRun(un, un.runs[0].id);
  assert.equal(footerText(on, 'Discover'), '6 Runs now, 0 Waits');
  assert.equal(s.runs[2].selected, true, 'the input state is not mutated');
  assert.deepEqual(selectRecommended(s).runs.map((r) => r.selected), [true, true, true, false, false, false], 'Select recommended ticks exactly the top 3 (REQ-830)');
});

test('T-587-UI-07: same input, same plan (deterministic) and every run is a valid G2 plan object', async () => {
  const { planRuns, toPlanObjects } = await load();
  assert.deepEqual(planRuns(input()), planRuns(input()));
  const plans = toPlanObjects(planRuns(input()), { sessionId: '42', runType: 'Discover', plannedAt: '2026-11-28T12:00:00.000Z' });
  assert.equal(plans.length, 6);
  const ids = new Set();
  plans.forEach((p, i) => {
    assert.ok(validate(p), `${p.plan_id}: ${JSON.stringify(validate.errors)}`);
    assert.equal(p.plan_version, 1);
    assert.equal(p.order, i + 1);
    assert.equal(p.run_type, 'Discover');
    ids.add(p.plan_id);
  });
  assert.equal(ids.size, 6, 'plan ids are unique');
  assert.deepEqual(plans[0].context_tables.length, 4);
  assert.ok(!('user_use_cases' in plans[0]) || plans[0].user_use_cases.length === 0);
});

test('T-587-UI-11: Match places a use case on a run only when its tables are there; the rest is "No supporting data"', async () => {
  const { planRuns, toPlanObjects, footerText } = await load();
  const s = planRuns(input({ userUseCases: USE_CASES, runType: 'Match' }));
  assert.deepEqual(s.runs.map(label), ['Finance', 'Orders', 'Customers/Customer Service'], 'a run with no use case is not proposed (Domains order, REQ-606 finding 12)');
  assert.deepEqual(s.runs[1].useCases.map((u) => u.ref), ['u1', 'u5']);
  assert.deepEqual(s.runs[2].useCases.map((u) => u.ref), ['u3'], 'a tie goes to the run earlier in order');
  assert.deepEqual(s.unmapped.map((u) => u.ref), ['u4'], 'never forced into a run');
  assert.equal(footerText(s, 'Match'), '3 runs, 4 of 5 use cases placed');
  const plans = toPlanObjects(s, { sessionId: '42', runType: 'Match', plannedAt: '2026-11-28T12:00:00.000Z' });
  for (const p of plans) assert.ok(validate(p), JSON.stringify(validate.errors));
  assert.equal(plans[1].run_type, 'Match');
  assert.deepEqual(plans[1].user_use_cases.map((u) => u.ref), ['u1', 'u5']);
});

test('RC7W-D2-02: an unplaced typed use case still reaches the agent in the first selected run (must-fail on the base)', async () => {
  const { planRuns, toggleRun, toPlanObjects } = await load();
  const typed = [...USE_CASES.filter((u) => u.ref !== 'u4'), { ref: 'u6', text: 'Next best product' }]; // typed with no tables field
  const planned = planRuns(input({ userUseCases: typed, runType: 'Match' }));
  const s = toggleRun(planned, planned.runs[0].id);
  assert.deepEqual(s.unmapped.map((u) => u.ref), ['u6']);
  const plans = toPlanObjects(s, { sessionId: '42', runType: 'Match', plannedAt: '2026-11-28T12:00:00.000Z' });
  for (const p of plans) assert.ok(validate(p), JSON.stringify(validate.errors));
  assert.deepEqual(plans.map((p) => p.user_use_cases.map((u) => u.ref)), [['u2'], ['u1', 'u5', 'u6'], ['u3']], 'the first selected run (run 1 is off) carries it');
  assert.deepEqual(plans[1].user_use_cases[2], { ref: 'u6', text: 'Next best product' });
});

// RC11K3-K02-01: the Domains step writes domains with no signal, so ranking by signal ties at 0; the biggest run (Sales, 32 tables) ranks first, not Calendar or Customer.
test('T-648-03: with no signal on any domain the run with the most tables ranks first', async () => {
  const { planRuns } = await load();
  const t = (p, n) => Array.from({ length: n }, (_, i) => `main.${p}.t${i}`);
  const domains = [{ name: 'Calendar', tables: t('cal', 4) }, { name: 'Customer', tables: t('cus', 4) }, { name: 'Sales', tables: t('sal', 32) }];
  const { runs } = planRuns({ domains, hubs: [], links: [], tables: domains.flatMap((d) => d.tables), runType: 'Discover', userUseCases: [] });
  assert.deepEqual(runs.map((r) => r.domain), ['Sales', 'Calendar', 'Customer']);
});
