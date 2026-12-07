// REQ-E2E-01: merging small domains into a domain that has subdomains must still give plan objects the launch route accepts (subdomain names are two words).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { planRuns, mergeDomains, toPlanObjects } from '../../src/lib/runPlanner.js';

const { $schema, $id, ...SCHEMA } = JSON.parse(fs.readFileSync(new URL('../../../shared/run_plan.schema.json', import.meta.url), 'utf8'));
const validate = new (createRequire(import.meta.url)('ajv'))().compile(SCHEMA);
const tbl = (p, n) => Array.from({ length: n }, (_, i) => `main.${p}.t${i}`);

test('REQ-E2E-01: merged domains give valid launch plans when the target has subdomains', () => {
  let input = { hubs: [], domains: [
    { name: 'Commerce', signal: 9, subdomains: [{ name: 'Order Flow', tables: tbl('o', 6), signal: 5 }, { name: 'Basket Items', tables: tbl('b', 4), signal: 4 }] },
    { name: 'Facilities', signal: 1, tables: tbl('f', 3) },
    { name: 'Finance', signal: 1, tables: tbl('n', 3) },
  ] };
  input = mergeDomains(mergeDomains(input, 'Facilities', 'Commerce'), 'Finance', 'Commerce');
  const state = planRuns(input);
  assert.equal(state.runs.length, 1);
  assert.equal(state.runs[0].coreTables.length, 16, 'no table is lost by the merge');
  for (const p of toPlanObjects(state, { sessionId: '1', runType: 'Discover', plannedAt: '2026-12-07T00:00:00.000Z' })) assert.ok(validate(p), JSON.stringify(validate.errors));
});
