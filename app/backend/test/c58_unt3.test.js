// c58 unt3 coverage: REQ-205 and REQ-248 (UNTESTED rows 21-30 of coord47/coverage_map.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { loadShowcases, showcaseKey } = require('../lib/showcase.js');

test('REQ-205 every shipped recorded demo loads and holds the reads and the MVP App its replay needs', () => {
  const demos = loadShowcases();
  assert.deepEqual(Object.keys(demos).sort(), ['kinds-retail', 'nyctaxi', 'tpcds-retail']);
  for (const [id, demo] of Object.entries(demos)) {
    assert.ok(Object.keys(demo.inspire).length > 0, `${id} has Inspire reads`);
    const mvps = Object.values(demo.mvps);
    assert.ok(mvps.length > 0, `${id} has an MVP App`);
    for (const mvp of mvps) assert.ok(mvp.api[showcaseKey('GET', '/api/app')], `${id} MVP answers GET /api/app`);
  }
});

test('REQ-248 the five regressions of the 5f25842ad merges stay fixed: exact JSON sites, bounded launch-record write, tab names', () => {
  const dir = __dirname;
  const files = ['exactJsonSites.test.js', 'launchRecordWrite.test.js', 'tabNames.test.js'].map((f) => path.join(dir, f));
  const run = spawnSync(process.execPath, ['--test', ...files], { encoding: 'utf8', cwd: path.join(dir, '..') });
  assert.equal(run.status, 0, (run.stdout || '').slice(-1500) + (run.stderr || '').slice(-500));
});
