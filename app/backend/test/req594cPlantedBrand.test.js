const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = path.resolve(__dirname, '..', 'lib');
const fl = path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib');
const load = (mutate) => {
  const src = fs.readFileSync(path.join(fl, 'valueFormula.js'), 'utf8');
  const out = mutate ? mutate(src) : src;
  if (mutate) assert.notEqual(out, src, 'the plant changed the copy');
  const tag = `.mutated${process.pid}${Math.random().toString(36).slice(2)}`;
  const formulaCopy = path.join(fl, `${tag}.js`);
  const calcCopy = path.join(lib, `${tag}.js`);
  fs.writeFileSync(formulaCopy, out);
  fs.writeFileSync(calcCopy, fs.readFileSync(path.join(lib, 'valueDriversCalc.js'), 'utf8').replace("'../../frontend/src/lib/valueFormula.js'", `'../../frontend/src/lib/${tag}.js'`));
  try { return require(calcCopy); } finally { fs.rmSync(formulaCopy, { force: true }); fs.rmSync(calcCopy, { force: true }); }
};

function check(C) {
  assert.equal(C.amountOf('brand_perception', { customers_reached: 10000, value_per_customer: 200, retention_uplift_pct: 2 }), 40000);
  assert.equal(C.amountOf('external_factor', { base_revenue_per_year: 1200000, uplift_pct: 5, months_active: 6 }), 30000);
}

test('REQ-594c must-keep: brand perception and an external factor are priced by their own formula', () => {
  check(load());
});

test('REQ-594c must-fail: a copy whose brand perception formula ignores retention uplift is caught', () => {
  const C = load((j) => j.replace('effect: (i) => i.retention_uplift_pct / 100 },', 'effect: () => 0.01 },'));
  assert.throws(() => check(C), assert.AssertionError);
});
