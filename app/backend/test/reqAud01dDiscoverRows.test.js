// REQ-AUD-01d: a row the Discover job wrote (note 'discover') is priced again on read (G3), the later of two version-1 saves wins, and a defaults row is an estimate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const VA = require('../lib/valueAnswers');
const VT = require('../lib/valueTotals');

const FIXTURES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'shared', 'value_case_plan_fixtures.json'), 'utf8'));
const caseOf = (name) => FIXTURES.cases.find((c) => c.name === name);
const rowOf = (c, { note = 'discover', yearly = c.row.yearly, answers = c.row.answers } = {}) => ({
  use_case_id: 'N01-U01', version: '1', answers: JSON.stringify(answers), yearly: JSON.stringify(yearly), saved_at: '2026-12-01 10:00:00', saved_by: 'go/inspire Discover', note });
const useCase = (row) => VT.useCaseOf({ id: 'N01-U01', saved: VA.versionOf(row), table: 'main.s.orders' });

test('G3: an untampered discover row reads as calculated, with the stored amount', () => {
  const c = caseOf('approved_in_range');
  const got = useCase(rowOf(c));
  assert.equal(got.status, 'calculated');
  assert.equal(got.amount, c.row.yearly.total.amount);
});

test('G3: a discover row whose yearly drifted reads re-priced and no longer calculated', () => {
  const c = caseOf('approved_in_range');
  const drifted = { ...c.row.yearly, total: { ...c.row.yearly.total, amount: c.row.yearly.total.amount * 1.5 } };
  // The job stamped its own total, so the review covers the drifted amount: only the re-price can show the JS number.
  const answers = { ...c.row.answers, plan: { ...c.row.answers.plan, review: { ...c.row.answers.plan.review, accepted_amount: drifted.total.amount } } };
  const got = useCase(rowOf(c, { yearly: drifted, answers }));
  assert.equal(got.status, 'estimated');
  assert.equal(got.amount, c.row.yearly.total.amount);
  // The same drifted row saved by a person (no note) is kept as stored: only the Discover rows are priced again.
  assert.equal(VA.versionOf(rowOf(c, { note: '', yearly: drifted, answers })).yearly.total.amount, drifted.total.amount);
});

test('G3: a plan the engine refuses keeps the stored yearly', () => {
  const c = caseOf('approved_in_range');
  const answers = { ...c.row.answers, drivers: { risk_avoided: { on: true, inputs: { reduction_pct: -5 } } } };
  assert.equal(VA.versionOf(rowOf(c, { answers })).yearly.total.amount, c.row.yearly.total.amount);
});

test('a defaults row never reads as calculated (its plan basis is not the use case plan, so the totals leave it out as not_estimated)', () => {
  const c = caseOf('no_model_defaults');
  const read = VA.versionOf(rowOf(c));
  assert.equal(read.answers.source, 'defaults');
  assert.equal(read.answers.calculated, false);
  assert.notEqual(useCase(rowOf(c)).status, 'calculated');
});

test('tie-break: the answers reads order two version-1 rows by the later saved_at', () => {
  const latest = VA.latestSql('t', '42').sql;
  assert.match(latest, /ORDER BY version DESC, saved_at DESC\) AS rn/);
  assert.match(VA.latestSql('t', ['42', '43']).sql, /ORDER BY version DESC, saved_at DESC\) AS rn/);
  assert.match(VA.historySql('t', '42', 'N01-U01').sql, /ORDER BY version DESC, saved_at DESC LIMIT/);
});
