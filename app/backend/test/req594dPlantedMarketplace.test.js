const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = path.resolve(__dirname, '..', 'lib');
const load = (mutate) => {
  const src = fs.readFileSync(path.join(lib, 'marketplaceListings.js'), 'utf8');
  const out = mutate ? mutate(src) : src;
  if (mutate) assert.notEqual(out, src, 'the plant changed the copy');
  const copy = path.join(lib, `.mutated${process.pid}${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(copy, out);
  try { return require(copy); } finally { fs.rmSync(copy, { force: true }); }
};

const LISTING = { id: 'l1', name: 'Consumer price index', provider: 'Open Stats', keywords: ['inflation'], share: 'open_stats_cpi' };

function check(M) {
  const open = M.accessOf(LISTING, []);
  assert.equal(open.state, 'request_access', 'not installed asks for access');
  assert.match(open.url, /\/marketplace\/consumer\/listings\/l1$/);
  const installed = M.accessOf(LISTING, [{ name: 'cpi_catalog', share: 'open_stats_cpi' }]);
  assert.equal(installed.state, 'installed');
  assert.equal(installed.catalog, 'cpi_catalog');
}

test('REQ-594d must-keep: a listing not installed asks for access, an installed one is read from its catalog', () => {
  check(load());
});

test('REQ-594d must-fail: a copy that never offers Request Access is caught', () => {
  const M = load((s) => s.replace("state: 'request_access'", "state: 'installed'"));
  assert.throws(() => check(M), assert.AssertionError);
});
