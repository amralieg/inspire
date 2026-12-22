// REQ-591 board half: use cases streamed as __inspire_step rows (result_json.use_cases[]) appear as each row arrives, keep their order,
// and a later scored update for the same card fills it in without a second card. A planted mutation (a card per row) must be caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { liveUseCasesOf } from '../src/lib/liveUseCases.js';

const SRC = new URL('../src/lib/liveUseCases.js', import.meta.url);
const row = (n, at, extra = {}) => ({ step_id: n, result_json: { event_at: at, use_cases: [{ id: `AI-01-U0${n}`, name: `Forecast weekly demand ${n}`, business_domain: 'Sales' }], ...extra } });
const scored = (n, at) => ({ step_id: 90 + n, result_json: { event_at: at, scored_use_cases: [{ id: `AI-01-U0${n}`, name: `Forecast weekly demand ${n}`, value: 'High', priority: 'P1' }] } });

function check(fn) {
  const steps = [row(1, '2026-01-01T00:00:01'), row(2, '2026-01-01T00:00:02')];
  assert.deepEqual(fn(steps).map((u) => u.No), ['AI-01-U01', 'AI-01-U02'], 'each streamed card shows as its row arrives');
  const more = [...steps, row(3, '2026-01-01T00:00:03'), scored(1, '2026-01-01T00:00:04'), row(1, '2026-01-01T00:00:05')];
  const list = fn(more);
  assert.deepEqual(list.map((u) => u.No), ['AI-01-U01', 'AI-01-U02', 'AI-01-U03'], 'order kept, a repeated or scored row never makes a second card');
  assert.equal(list[0]._value, 'High', 'the scored update lands on the same card');
}

test('591 must-keep: streamed rows show at once, keep order, and a repeat merges into one card', () => check(liveUseCasesOf));

test('591 planted mutation (a card per row) is caught', async () => {
  const mutated = readFileSync(SRC, 'utf8').replace('byKey.set(key, { ...existing, ...fields(existing)', "byKey.set(key + '|' + byKey.size, { ...existing, ...fields(existing)");
  assert.notEqual(mutated, readFileSync(SRC, 'utf8'), 'the mutation must apply');
  const file = join(mkdtempSync(join(tmpdir(), 'm591-')), 'liveUseCases.mjs');
  writeFileSync(file, mutated);
  const { liveUseCasesOf: broken } = await import(file);
  assert.throws(() => check(broken), assert.AssertionError); // the mutated board shows: expected 2 cards, got 3 after a repeat
});
