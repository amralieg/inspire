// REQ-1552 (Amr, 20 Dec): during a first value-all run, at every progress tick the count next to the progress bar equals the count in the top box.
// Runs the two real counters on the same run rows: runProgress (the bar, valueBulk.js) and runCountsOf with valuedNowOf (the top box, runCounts.js,
// the call site in ResultsPage.jsx), while the server totals stay behind the run, as they do while they refetch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCountsOf, valuedNowOf } from '../src/lib/runCounts.js';

// valueBulk.js pulls in react through calculatedValue.js, which a plain node run without npm ci cannot load, so the real runProgress is cut
// out of its source and run here (moneyText is its only outside call).
const bulkSource = readFileSync(new URL('../src/lib/valueBulk.js', import.meta.url), 'utf8');
const progressSource = bulkSource.slice(bulkSource.indexOf('export function runProgress'), bulkSource.indexOf('\n}\n', bulkSource.indexOf('export function runProgress')) + 2).replace('export function', 'function');
const runProgress = new Function('moneyText', `${progressSource}; return runProgress;`)((unit, amount) => `${unit} ${amount}`);

const ids = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
const ucs = ids.map((id) => ({ id }));
const idOf = (uc) => uc.id;
const row = (id, state) => ({ id, state, yearly: state === 'done' ? { total: { amount: 10, unit: 'USD' } } : undefined });
const rowsAt = (n) => ids.map((id, i) => row(id, i < n ? 'done' : 'waiting'));
const STALE = { use_cases: {} }; // the server totals have not refetched: no use case has a saved value yet
const doneIdsOf = (rows) => new Set(rows.filter((r) => r.state === 'done').map((r) => String(r.id)));
const boxOf = (rows, totals, valued = valuedNowOf) => runCountsOf(ucs, { valued: valued(doneIdsOf(rows), totals, idOf) }).valued;

test('REQ-1552: at every tick of a first run the top box count equals the bar count, with the server totals behind', () => {
  for (let tick = 0; tick <= ids.length; tick += 1) {
    const rows = rowsAt(tick);
    assert.equal(runProgress(rows).done, tick);
    assert.equal(boxOf(rows, STALE), runProgress(rows).done, `tick ${tick}`);
  }
});

test('REQ-1552 must-keep: values the server already saved still count, and a finished run that the totals caught up with agrees', () => {
  const saved = { use_cases: { u5: { status: 'calculated' }, u6: { status: 'estimated' } } };
  assert.equal(boxOf(rowsAt(0), saved), 2, 'earlier saved values count');
  assert.equal(boxOf(rowsAt(6), { use_cases: Object.fromEntries(ids.map((i) => [i, { status: 'measured' }])) }), runProgress(rowsAt(6)).done);
});

test('REQ-1552 must-fail: a box that reads only the server totals trails the bar and is caught', () => {
  const totalsOnly = (_done, totals, id) => (uc) => ['calculated', 'estimated', 'measured'].includes(totals?.use_cases?.[id(uc)]?.status);
  const rows = rowsAt(3);
  assert.notEqual(boxOf(rows, STALE, totalsOnly), runProgress(rows).done, 'the old box says 0 while the bar says 3');
});

test('REQ-1552: ResultsPage builds its count from valuedNowOf with the run done ids', () => {
  const page = readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /valued: valuedNowOf\(runDoneIds, valueTotals, trackingIdOf\)/);
  assert.match(page, /\['Value calculated', `\$\{qualityBarCounts\.valued\} of \$\{archiveCounts\.active\}`\]/);
});

test('REQ-1552 walk rc.3: values the server already saved count in the bar too, so bar and box agree at every tick', () => {
  const saved = { use_cases: { u1: { status: 'estimated' }, u2: { status: 'calculated' } } };
  const valued = valuedNowOf(new Set(), saved, String);
  for (let tick = 0; tick <= ids.length; tick += 1) {
    const rows = rowsAt(tick);
    assert.equal(boxOf(rows, saved), runProgress(rows, valued).done, `tick ${tick}`);
  }
  assert.equal(runProgress(rowsAt(0), valued).done, 2);
});
