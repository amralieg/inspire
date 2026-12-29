import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const SRC = new URL('../src/', import.meta.url).pathname;
const { valueEstimateOf } = await import('../src/lib/v130UseCase.js');
const { withoutStoredCount } = await import('../src/lib/runOutcome.js');
const { qualityBarCountText } = await import('../src/lib/qualityBarWording.js');
const { estimateOf } = createRequire(import.meta.url)('../../backend/lib/valueEstimate.js');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; }).filter((p) => /\.(jsx?|mjs)$/.test(p));

test('REQ-182 / REQ-116: a stored "(currency not known)" estimate is never shown, it names the next step', () => {
  const stale = '7K-18.7K a year (currency not known), if weekly revenue rises 3-8%';
  const text = valueEstimateOf({ value_estimate_text: stale, 'Value Estimate': JSON.stringify({ status: 'measured', currency: null, text: stale }) }).text;
  assert.doesNotMatch(text, /currency not known/);
  assert.match(text, /run Discover again/);
});

test('REQ-182 / REQ-165: one wording of the quality count, a stored old wording is stripped', () => {
  assert.equal(qualityBarCountText(10, 3), '3 of 10 use cases meet your quality bar');
  assert.equal(withoutStoredCount('4 of 6 use cases meet your Good bar. Next: review them.'), 'Next: review them.');
  assert.equal(withoutStoredCount('2 of 2 use cases found meet the quality bar; one table is empty.'), 'one table is empty.');
});

const fixed = (amount, app) => ({ app, money: { base: 'USD', value: { method: 'fixed', amount } } });
test('REQ-182 / REQ-078: the first rule with a money value wins, the list order decides, a rule without a value is skipped', () => {
  const none = { app: 'none', money: {} };
  const a = estimateOf({ baseline: 10, rules: [none, fixed(2, 'first'), fixed(5, 'second')] });
  const b = estimateOf({ baseline: 10, rules: [none, fixed(5, 'second'), fixed(2, 'first')] });
  assert.deepEqual([a.status, a.app, a.amount], ['estimated', 'first', 20]);
  assert.deepEqual([b.status, b.app, b.amount], ['estimated', 'second', 50]);
});

test('REQ-182 / REQ-078: a "cannot" line for a borrowed rule says the rule is borrowed, an own rule line says it is its own', () => {
  const src = readFileSync(path.join(SRC, 'components/ValueEstimateLine.jsx'), 'utf8');
  assert.match(src, /estimate\.borrowed\s*\?\s*`Cannot estimate yet: this use case has no money rule of its own\. It borrows/);
  assert.match(src, /: `Cannot estimate yet: this use case's money rule values each record by/);
});

test('REQ-182: the "Set a money rule" copy is written once in the app source, not duplicated across surfaces', () => {
  const hits = walk(SRC).filter((p) => /Set a money rule to see the value at stake/.test(readFileSync(p, 'utf8')));
  assert.deepEqual(hits.map((p) => path.relative(SRC, p)), ['components/ValueEstimateLine.jsx']);
});
