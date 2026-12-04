// C36-W1b-07/08/09: the run plan of a big scope: top 2 selected, large domains split, shared hubs reported, folded list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planRuns, foldRuns, FIRST_ROWS } from '../src/lib/runPlanner.js';

// 25 domains, 4,852 tables; domain D00 has 106 tables; every table of a domain links to a hub-ish table of three others.
const sizes = Array.from({ length: 25 }, (_, i) => (i === 0 ? 106 : i === 24 ? 4852 - 106 - 23 * 190 : 190));
const domains = sizes.map((n, i) => ({ name: `D${String(i).padStart(2, '0')}`, tables: Array.from({ length: n }, (_, k) => `c.s.d${i}_t${k}`) }));
const links = [];
// d0 tables 0..9 link into d1 (more business links than any other domain); every domain links to c.s.d2_t0 (a shared hub).
for (let k = 0; k < 10; k += 1) links.push({ from: `c.s.d0_t${k}.id`, to: `c.s.d1_t${k}.id` });
for (let i = 3; i < 25; i += 1) links.push({ from: `c.s.d${i}_t1.id`, to: 'c.s.d2_t0.id' });
const plan = planRuns({ domains, hubs: [], links, tables: domains.flatMap((d) => d.tables) });

test('C36-W1b-07: exactly 2 runs are selected by default and the order is by signal, not by size', () => {
  assert.equal(plan.runs.filter((r) => r.selected).length, 2);
  assert.ok(plan.runs[0].selected && plan.runs[1].selected);
  assert.ok(plan.runs[0].signal > 0);
  for (let i = 1; i < plan.runs.length; i += 1) assert.ok(plan.runs[i - 1].signal >= plan.runs[i].signal);
  assert.ok(plan.runs[0].coreTables.length < 190 || plan.runs[0].signal > plan.runs[plan.runs.length - 1].signal);
});

test('C36-W1b-09: no run has more than 40 core tables and shared hubs are reported', () => {
  assert.ok(plan.runs.every((r) => r.coreTables.length <= 40));
  assert.ok(plan.runs.some((r) => r.domain === 'D00' && r.subdomains.length));
  assert.ok(plan.hubs.includes('c.s.d2_t0'));
  assert.ok(plan.runs.every((r) => r.coreTables.includes('c.s.d2_t0') || r.contextTables.includes('c.s.d2_t0')));
});

test('C36-W1b-08: the plan step renders at most 2 + 10 run rows before expand', () => {
  const folded = foldRuns(plan.runs, false);
  assert.ok(folded.shown.length <= 2 + 10 && FIRST_ROWS === 12);
  assert.equal(folded.shown.length + folded.hidden, plan.runs.length);
  assert.equal(foldRuns(plan.runs, true).shown.length, plan.runs.length);
});
