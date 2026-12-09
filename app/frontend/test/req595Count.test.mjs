// REQ-595a/b: the run row counts only built MVPs, names stopped builds apart, and value sort puts use cases with no value last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runFigureParts, compareNullsLast, runCounts, sortedColumn } from '../src/lib/reviewFigures.js';
import { liveCountText } from '../src/lib/liveUseCases.js';

const base = { use_cases: 4, domains: 2 };
const mvpText = (figures) => runFigureParts({ ...base, ...figures }).slice(2).join(' | ');

test('595b: two failed builds never read as MVPs built', () => {
  const text = mvpText({ mvps_started: 2, mvps_live: 0, mvps_failed: 2 });
  assert.doesNotMatch(text, /2 MVPs/);
  assert.match(text, /2 builds stopped/);
});

test('595b: one built and one failed reads 1 MVP built', () => {
  const text = mvpText({ mvps_started: 2, mvps_live: 1, mvps_failed: 1 });
  assert.match(text, /1 MVP built/);
  assert.match(text, /1 build stopped/);
});

test('595a: value 5, none, 9 sorts 9, 5, none high to low and 5, 9, none low to high', () => {
  const rows = [5, null, 9];
  const sorted = (sign) => [...rows].sort((a, b) => compareNullsLast(a, b, sign));
  assert.deepEqual(sorted(-1), [9, 5, null]);
  assert.deepEqual(sorted(1), [5, 9, null]);
});

// REQ-593 M3 rest of class: the Runs list says the count is before dedup until dedup has run.
const ucLabel = (total, deduped, running) => runCounts({ total, deduped }, null, {}, { running }).items.find((i) => i.key === 'use_cases').label;
const BEFORE = 'before dedup (duplicates may remain)';

test('T-593-M3-02a: a running run whose dedup has not run says use cases so far, before dedup', () => {
  assert.equal(ucLabel(360, false, true), `use cases so far, ${BEFORE}`);
  assert.equal(ucLabel(1, false, true), `use case so far, ${BEFORE}`);
});

test('T-593-M3-02b: deduped running keeps so far; not running says use cases', () => {
  assert.equal(ucLabel(360, true, true), 'use cases so far');
  assert.equal(ucLabel(360, false, false), 'use cases');
});

test('T-593-M3-02c: the Runs list live record carries dedupFinished next to liveUseCasesOf', () => {
  const src = readFileSync(new URL('../src/pages/ChoosePage.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('liveUseCasesOf(d?.steps)') && l.includes('setLive'));
  assert.ok(line && line.includes('dedupFinished('), 'setLive line passes dedupFinished(');
});

test('RC11D-C3-01: a finished run shows the final kept count, with no so far and no Arriving now copy', () => {
  assert.equal(liveCountText(24, true, true), '24 use cases');
  assert.equal(liveCountText(1, false, true), '1 use case');
  assert.equal(liveCountText(5, true), '5 use cases so far');
  // REQ-165 (045dea717): the final count waits for the run figures, never the stored count while they load.
  const mon = readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');
  assert.match(mon, /<ArrivingNow[^>]*finalCount=\{isComplete && figures !== undefined \? \(outcome\.found \|\| liveUseCases\.length\) : null\}/);
  const arr = readFileSync(new URL('../src/components/monitor/ArrivingNow.jsx', import.meta.url), 'utf8');
  assert.match(arr, /finalCount != null \? 'Use cases' : 'Arriving now'/);
  assert.match(arr, /liveCountText\(finalCount \?\? useCases\.length, afterDedup, finalCount != null\)/);
});

test('RC7W-W3-07: the second click on a header reverses the order even when every row ties', () => {
  const rows = ['a', 'b', 'c'];
  const tie = () => 0;
  assert.deepEqual(sortedColumn(rows, tie, 'asc'), ['a', 'b', 'c']);
  assert.deepEqual(sortedColumn(rows, tie, 'desc'), ['c', 'b', 'a']);
});
