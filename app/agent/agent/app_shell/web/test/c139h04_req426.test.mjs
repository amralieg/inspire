// REQ-426 (PRESENT proof, c139h04): every kind maps to one mode, the per-mode counts match the plan, and each kind opens the Work of its own mode.
// The invariants run on a planted broken mapper (must fail) and on the real code (must keep).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODES, hasWork, layoutMode, pageMode } from '../src/modes.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REGISTRY = JSON.parse(readFileSync(join(HERE, '..', '..', 'kinds.json'), 'utf8'));
const LAYOUTS = Object.fromEntries(REGISTRY.layouts.map((l) => [l.id, { id: l.id, contract: l.contract || '' }]));
const EXPECTED = { queue: 33, plan: 5, forecast: 2, scenarios: 2, explore: 6, ask: 3 };

function perModeInvariant(modeOf) {
  const counts = Object.fromEntries(Object.keys(MODES).map((m) => [m, 0]));
  for (const kind of REGISTRY.kinds) {
    const mode = modeOf(LAYOUTS[kind.layout]);
    assert.ok(MODES[mode], `${kind.id} maps to a known mode, got ${mode}`);
    counts[mode] += 1;
  }
  assert.deepEqual(counts, EXPECTED);
}

const pageOf = (kind) => {
  const l = LAYOUTS[kind.layout];
  return { id: 'p', layout: { id: l.id, contract: l.contract }, records: { table: 't' }, ...(l.contract === 'scenario' ? { scenario: { levers: [] } } : {}) };
};
function everyKindHasItsOwnWork(hasWorkFn, modeFn) {
  for (const kind of REGISTRY.kinds) {
    const page = pageOf(kind);
    if (modeFn(page).queue) continue;
    assert.equal(hasWorkFn(page), true, `${kind.id}: work of its own mode`);
  }
}

test('REQ-426 must-fail: a mapper that sends every kind to the queue mode is caught', () => {
  assert.throws(() => perModeInvariant(() => 'queue'));
});
test('REQ-426 must-keep: the real mapper gives 33 queue, 5 plan, 2 forecast, 2 scenarios, 6 explore, 3 ask', () => {
  assert.equal(REGISTRY.kinds.length, 51);
  perModeInvariant(layoutMode);
});
test('REQ-426 must-fail: a hasWork that is false for the non-queue kinds is caught', () => {
  assert.throws(() => everyKindHasItsOwnWork(() => false, pageMode));
});
test('REQ-426 must-keep: the real hasWork is true for every non-queue kind', () => {
  everyKindHasItsOwnWork(hasWork, pageMode);
});
