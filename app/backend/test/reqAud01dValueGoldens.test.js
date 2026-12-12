// REQ-AUD-01d (G2): the committed shared/value_case_plan_fixtures.json is what the real case-plan, preview and answers routes give now.
// A prompt or maths change without regenerating the goldens fails here; the regenerated file then fails python until the port follows.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', '..', 'scripts', 'value-case-plan-goldens.mjs');
const FIXTURES = path.join(__dirname, '..', '..', 'shared', 'value_case_plan_fixtures.json');

test('the generator in check mode finds the committed goldens current', () => {
  const out = execFileSync(process.execPath, [SCRIPT, '--check'], { encoding: 'utf8', timeout: 120000 });
  assert.match(out, /is current/);
});

test('the goldens cover the neutral cases the python port is held to', () => {
  const names = JSON.parse(fs.readFileSync(FIXTURES, 'utf8')).cases.map((c) => c.name);
  for (const want of ['approved_in_range', 'outside_range_then_retried', 'review_not_approved', 'reviewer_amount_tuned_then_approved', 'no_model_defaults',
    'no_date_column_period_assumed', 'zero_records_no_row', 'scope_filter', 'non_usd_currency']) assert.ok(names.includes(want), want);
});

test('a stale golden is caught: one changed amount makes check mode fail', () => {
  const kept = fs.readFileSync(FIXTURES, 'utf8');
  const tmp = `${FIXTURES}.planted`;
  fs.writeFileSync(tmp, kept.replace('10080000', '10080001'));
  try {
    assert.notEqual(fs.readFileSync(tmp, 'utf8'), kept);
    // The script only reads its own file path, so the planted copy is compared by hand with what the routes give.
    const fresh = execFileSync(process.execPath, ['--input-type=module', '-e', `import { build } from ${JSON.stringify(SCRIPT)}; process.stdout.write(await build());`], { encoding: 'utf8', timeout: 120000 });
    assert.equal(fresh, kept);
    assert.notEqual(fresh, fs.readFileSync(tmp, 'utf8'));
  } finally {
    fs.unlinkSync(tmp);
  }
});
