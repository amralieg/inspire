// R8-Q6: the plan object carries the run's signalText as `reason` (the Runs page detail panel shows it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { toPlanObjects } from '../../src/lib/runPlanner.js';

test('R8-Q6 toPlanObjects carries signalText as reason', () => {
  const run = (id, extra = {}) => ({ id, domain: 'Finance', subdomains: [], coreTables: [`m.s.${id}`], contextTables: [], useCases: [], ...extra });
  const [a, b] = toPlanObjects({ runType: 'Discover', runs: [run('a', { signalText: 'x' }), run('b')], unmapped: [] }, { sessionId: '1', plannedAt: '2026-11-28T12:00:00.000Z' });
  assert.equal(a.reason, 'x');
  assert.equal('reason' in b, false);
});
