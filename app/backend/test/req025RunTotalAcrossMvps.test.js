const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../lib/inspireValue');

const row = (part, id, currency, amount, measured = 0) => ({ part, use_case_id: id, kind: 'money', currency, unit: null, amount, measured });
const money = (unit, amount) => ({ kind: 'money', unit, amount });

test('REQ-025: the run total at stake and saved is the sum of its MVPs, per currency', () => {
  const rows = [
    row('stake', 'N01-U01', 'USD', 5000000, 1), row('saved', 'N01-U01', 'USD', 1200),
    row('stake', 'N02-U01', 'USD', 2000000, 1), row('saved', 'N02-U01', 'USD', 300),
    row('stake', 'N03-U01', 'USD', 750000, 1), row('saved', 'N03-U01', 'USD', 50),
    row('stake', 'N04-U01', 'EUR', 400000, 1), row('saved', 'N04-U01', 'EUR', 40),
  ];
  const { use_cases: byCase, run } = V.valueOfSession(rows);
  const sum = (key, unit) => Object.values(byCase).flatMap((u) => u[key]).filter((e) => e.unit === unit).reduce((s, e) => s + e.amount, 0);
  assert.equal(run.at_stake.find((e) => e.unit === 'USD').amount, 7750000);
  assert.equal(run.saved.find((e) => e.unit === 'USD').amount, 1550);
  assert.equal(run.at_stake.find((e) => e.unit === 'EUR').amount, 400000, 'another currency is its own row, never added');
  for (const unit of ['USD', 'EUR']) {
    assert.equal(run.at_stake.find((e) => e.unit === unit).amount, sum('at_stake', unit), `run at stake ${unit} equals the sum of its MVPs`);
    assert.equal(run.saved.find((e) => e.unit === unit).amount, sum('saved', unit), `run saved ${unit} equals the sum of its MVPs`);
  }
  assert.equal(run.mvps_measured, 4);
});

test('REQ-025: an MVP not yet measured adds nothing to the run total and is not counted as measured', () => {
  const { run } = V.valueOfSession([row('stake', 'N01-U01', 'USD', 5000000, 1), row('stake', 'N02-U01', 'USD', null, 0)]);
  assert.deepEqual(run.at_stake, [money('USD', 5000000)]);
  assert.equal(run.mvps_measured, 1);
});
