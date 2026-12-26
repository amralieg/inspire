const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = path.resolve(__dirname, '..', 'lib');
const load = (mutate) => {
  const src = fs.readFileSync(path.join(lib, 'inspireJobParams.js'), 'utf8');
  const out = mutate ? mutate(src) : src;
  if (mutate) assert.notEqual(out, src, 'the plant changed the copy');
  const copy = path.join(lib, `.mutated${process.pid}${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(copy, out);
  try { return require(copy); } finally { fs.rmSync(copy, { force: true }); }
};

function check(m) {
  assert.equal(m.useCaseNameTag('Sales & Marketing: Q3 / Q4 uplift'), 'sales_marketing_q3_q4_uplift');
  assert.equal(m.useCaseNameTag('Café Résumé Scoring'), 'cafe_resume_scoring');
  assert.equal(m.useCaseNameTag('sales_marketing_q3_q4_uplift'), 'sales_marketing_q3_q4_uplift', 'the slug encodes to itself');
}

test('REQ-557 (REQ-340) must-keep: the use case name tag is a stable readable slug', () => {
  check(load());
});

test('REQ-557 (REQ-340) must-fail: a copy that keeps the ampersand in the tag is caught', () => {
  const m = load((s) => s.replace("replace(/[^a-z0-9]+/g, '_')", "replace(/[^a-z0-9&]+/g, '_')"));
  assert.throws(() => check(m), assert.AssertionError);
});
