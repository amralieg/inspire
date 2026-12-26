import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSessionsShortThenFull, sessionsUrl } from '../src/lib/sessionsRead.js';

const src = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const scope = { inspire_database: 'db', warehouse_id: 'wh' };

test('REQ-1631: the short read comes first, then the full read with all=1', async () => {
  const calls = [];
  await readSessionsShortThenFull(async (url, all) => { calls.push([url, all]); }, scope);
  assert.deepEqual(calls, [[sessionsUrl(scope, false), false], [sessionsUrl(scope, true), true]]);
  assert.doesNotMatch(calls[0][0], /all=1/);
  assert.match(calls[1][0], /all=1/);
});

test('REQ-1631: the full read waits for the short read', async () => {
  const order = [];
  await readSessionsShortThenFull(async (url, all) => { order.push(`start-${all}`); await new Promise((r) => setTimeout(r, 5)); order.push(`end-${all}`); }, scope);
  assert.deepEqual(order, ['start-false', 'end-false', 'start-true', 'end-true']);
});

test('REQ-1631: Choose and Match use cases both read runs through the shared helper', () => {
  for (const file of ['pages/ChoosePage.jsx', 'components/startWizard/MatchUseCasesStep.jsx']) {
    const source = src(file);
    assert.match(source, /readSessionsShortThenFull\(/, file);
    assert.doesNotMatch(source, /all: '1'/, file);
  }
});
