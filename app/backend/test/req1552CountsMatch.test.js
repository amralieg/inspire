// REQ-1552: during a first value-all run the count next to the progress bar equals the count in the top box at every tick.
// Runs the two real functions the page uses: runProgress (the bar) and runCountsOf with valuedOf (the header box).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const lib = (f) => import(pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', f)).href);
const IDS = ['N01-U01', 'N01-U02', 'N01-U03', 'N01-U04', 'N02-U01', 'N02-U02'];
const list = IDS.map((id) => ({ id, use_case: id }));
const rowsAt = (n) => IDS.map((id, i) => ({ id, state: i < n ? 'done' : i === n ? 'working' : 'waiting', yearly: i < n ? { total: { amount: 100, unit: 'USD' } } : null }));
// The server totals stay behind the run: they never carry a value during the first run.
const NO_VALUES = { use_cases: Object.fromEntries(IDS.map((id) => [id, { status: 'none' }])) };

const boxCount = async (rows, valuedFn) => {
  const { runCountsOf } = await lib('runCounts.js');
  const done = new Set(rows.filter((r) => r.state === 'done').map((r) => String(r.id)));
  return runCountsOf(list, { valued: valuedFn(done) }).valued;
};

test('REQ-1552 must-keep: at every tick of a first run the header count equals the bar count', async () => {
  const { runProgress } = await lib('valueBulk.js');
  const { valuedOf } = await lib('runCounts.js');
  for (let n = 0; n <= IDS.length; n += 1) {
    const rows = rowsAt(n);
    assert.equal(await boxCount(rows, (done) => valuedOf(done, NO_VALUES)), runProgress(rows).done, `tick ${n}`);
  }
});

test('REQ-1552 must-fail: a header that reads only the server totals trails the bar, and the guard sees it', async () => {
  const { runProgress } = await lib('valueBulk.js');
  const serverOnly = () => (uc) => ['calculated', 'estimated', 'measured'].includes(NO_VALUES.use_cases[uc.id]?.status); // the old behaviour
  const rows = rowsAt(3);
  assert.notEqual(await boxCount(rows, serverOnly), runProgress(rows).done, 'the old header shows 0 while the bar says 3');
});
