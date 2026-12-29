import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STANDING_SCENARIOS } from '../standingScenarios.mjs';
import { runStandingScenarios } from '../runStandingScenarios.mjs';

test('REQ-AUD-06 each standing scenario has its own test file', () => {
  assert.equal(new Set(STANDING_SCENARIOS.map((s) => s.test)).size, STANDING_SCENARIOS.length);
});

test('REQ-AUD-06 the runner reports a scenario whose test fails and none for a passing one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aud06-'));
  writeFileSync(join(dir, 'bad.test.js'), "require('node:test')('x', () => { throw new Error('boom'); });\n");
  writeFileSync(join(dir, 'ok.test.js'), "require('node:test')('x', () => {});\n");
  const at = (f) => [{ id: 'S', always: true, test: join(dir, f) }];
  assert.deepEqual(runStandingScenarios(at('ok.test.js'), '/').failed, []);
  assert.deepEqual(runStandingScenarios(at('bad.test.js'), '/').failed, ['S']);
});

test('REQ-AUD-06 the always-run scenarios all pass on this tree', () => {
  assert.deepEqual(runStandingScenarios().failed, []);
});
