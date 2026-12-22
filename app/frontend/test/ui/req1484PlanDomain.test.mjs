import test from 'node:test';
import assert from 'node:assert/strict';
import { toPlanObjects } from '../../src/lib/runPlanner.js';

const run = (domain, core) => ({ id: 'r1', domain, selected: true, subdomains: [], coreTables: core, contextTables: [], useCases: [] });
const plan = (domain, core) => toPlanObjects({ runs: [run(domain, core)], runType: 'Discover' }, { sessionId: 's', plannedAt: 't' })[0];

test('a multi word domain becomes one word the agent checker accepts', () => {
  const d = plan('Customer & Orders-2', ['c.s.a']).domain;
  assert.match(d, /^[A-Za-z][A-Za-z0-9&]*$/);
});

test('a digit led domain gets a letter prefix', () => {
  assert.match(plan('2024 Sales', ['c.s.a']).domain, /^[A-Za-z][A-Za-z0-9&]*$/);
});

test('a clean one word domain is unchanged and tables are listed once', () => {
  const p = plan('Sales', ['c.s.a', 'c.s.a', 'c.s.b']);
  assert.equal(p.domain, 'Sales');
  assert.deepEqual(p.core_tables, ['c.s.a', 'c.s.b']);
});
