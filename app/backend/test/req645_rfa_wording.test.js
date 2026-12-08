// REQ-645 / REQ-AUD-05: the blame sentence is gone from src and the no-destination fallback is worded neutrally.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const AR = require('../lib/accessRequest');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'dist' || e.name === 'test' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(js|jsx|mjs)$/.test(e.name) ? [path.join(dir, e.name)] : []));

test('REQ-645: "cannot ask for access on your behalf" appears in no src file', () => {
  const root = path.join(__dirname, '..', '..');
  const hits = [...walk(path.join(root, 'backend')), ...walk(path.join(root, 'frontend', 'src'))].filter((f) => /cannot ask for access/i.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});

test('REQ-645: the no-destination fallback is neutral (no "cannot", no blame)', () => {
  assert.doesNotMatch(AR.NO_DESTINATION, /cannot|can't|unable|failed/i);
  assert.match(AR.NO_DESTINATION, /Databricks admin/);
});
