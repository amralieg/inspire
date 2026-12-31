import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict199, verdict329, isNewBuild, buildMark, groupBySetting, groupingMode, pickGrouping, useCaseTitle, findUseCase, verdict331, faultBody } from '../mvp_build.mjs';

const row = (dflt) => ({ asset_status: JSON.stringify({ settings: [{ name: 'group_by', source: 'widget', default: dflt }] }) });
test('verdict199 passes on the real Global shape: column grouping before, none after, build setting all', () => {
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting(row('all')) }).ok, true);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting({ asset_status: { settings: [{ name: 'group_by', source: 'widget', default: '' }] } }) }).ok, true);
  assert.equal(verdict199({ before: ['payment method'], after: ['payment method'], setting: 'all' }).ok, false);
  assert.equal(verdict199({ before: [], after: [], setting: 'all' }).ok, false);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting(row('payment_method')) }).ok, false);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting({}) }).ok, false);
  assert.equal(groupingMode('all, region'), 'mixed');
});
test('a new build is read from the build record, not from a visible Open MVP', () => {
  const before = buildMark({ latest: { spec_version: 3, implement_run_id: 11, status: 'ready' } });
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 3, implement_run_id: 11, status: 'ready' } })), false);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 4, implement_run_id: 12, status: 'building' } })), false);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 4, implement_run_id: 12, status: 'ready' } })), true);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 3, implement_run_id: 13, status: 'ready_with_warnings' } })), true);
  assert.equal(isNewBuild(null, buildMark({ latest: { spec_version: 1, status: 'ready' } })), true);
  assert.equal(isNewBuild(null, buildMark({})), false);
});
test('verdict329 matches the exact label, not a substring', () => {
  assert.equal(verdict329(['plan tier'], 'plan_tier').ok, true);
  assert.equal(verdict329(['plan tier extra'], 'plan_tier').ok, false);
});
test('verdict329 accepts a real column whose name starts with all or global', () => {
  assert.equal(verdict329(['allocation'], 'allocation').ok, true);
  assert.equal(verdict329(['global region'], 'global_region').ok, true);
  assert.equal(verdict329([], 'allocation').ok, false);
});
test('the walk never picks a multi-column or recommended grouping', () => {
  assert.equal(pickGrouping([{ id: 'all' }, { id: 'region', rec: true }, { id: 'region,store' }], ''), undefined);
  assert.equal(pickGrouping([{ id: 'all' }, { id: 'region', rec: true }, { id: 'store' }], '').id, 'store');
  assert.equal(pickGrouping([{ id: 'region' }, { id: 'store' }], 'region').id, 'region');
});
test('the walk picks a use case title, never the Select all header', () => {
  assert.equal(useCaseTitle(['Select all', 'Select Churn risk by plan', 'Select Store demand']), 'Churn risk by plan');
  assert.equal(useCaseTitle(['Select all']), '');
  const list = [{ id: 7, name: 'Churn risk', user_use_case_name: 'Churn risk by plan' }, { id: 9, use_case_name: 'Store demand' }];
  assert.equal(findUseCase(list, 'Churn risk by plan').id, 7);
  assert.equal(findUseCase(list, 'Store demand').id, 9);
  assert.equal(findUseCase(list, 'all'), undefined);
});
test('REQ-331 reads the repair round the Build page shows and what it fixed, and needs the grouping kept', () => {
  const page = 'Build\nBuilt on attempt 2 of 3. What go/inspire fixed: a query read too much, so Genie rewrites it to aggregate in SQL and read fewer rows\nOpen MVP';
  const v = verdict331(page, ['payment method'], 'payment_method');
  assert.equal(v.state, 'PROVEN');
  assert.match(v.evidence, /fixed "a query read too much/);
  assert.equal(verdict331(page, ['all'], 'payment_method').state, 'FAIL');
  assert.equal(verdict331('Build\nBuilt on attempt 1 of 3\nOpen MVP', ['payment method'], 'payment_method').state, 'NOT-TRIGGERED');
});

test('REQ-331: --fault adds test_fault: true to the posted build spec and keeps the rest', () => {
  const sent = JSON.parse(faultBody(JSON.stringify({ session_id: '7', spec: { use_case_id: 'N01-U01' } })));
  assert.deepEqual(sent, { session_id: '7', spec: { use_case_id: 'N01-U01', test_fault: true } });
});
