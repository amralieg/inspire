import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSessionsShortThenFull, sessionsUrl } from '../src/lib/sessionsRead.js';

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

test('REQ-1631 with REQ-1630: both reads receive the abort signal and a leave between them starts no full read', async () => {
  const ctl = new AbortController();
  const seen = [];
  await readSessionsShortThenFull(async (url, all, signal) => { seen.push(signal); }, scope, { signal: ctl.signal });
  assert.deepEqual(seen, [ctl.signal, ctl.signal]);
  const calls = [];
  await assert.rejects(
    readSessionsShortThenFull(async (url, all) => { calls.push(all); ctl.abort(); }, scope, { signal: ctl.signal }),
    { name: 'AbortError' },
  );
  assert.deepEqual(calls, [false]);
});

test('REQ-1631: the Choose page reads runs through the shared helper', () => {
  const source = readFileSync(new URL('../src/pages/ChoosePage.jsx', import.meta.url), 'utf8');
  assert.match(source, /readSessionsShortThenFull\(/);
  assert.doesNotMatch(source, /all: '1'/);
});

test('REQ-1631: the Match step reads runs through the shared helper and keeps no read of its own', () => {
  const source = readFileSync(new URL('../src/components/startWizard/MatchUseCasesStep.jsx', import.meta.url), 'utf8');
  assert.match(source, /readSessionsShortThenFull\(/);
  assert.doesNotMatch(source, /all: '1'/);
  assert.doesNotMatch(source, /all=1/);
});
