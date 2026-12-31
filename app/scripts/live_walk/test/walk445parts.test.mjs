// REQ-445 R04: the walk reads the per-use-case Target KPI, not the review headline of all use cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kpiFact, kpiShown, sameValue } from '../walk445_parts.mjs';

const card = 'Target KPI\nTarget KPI: Customers at risk\nUnit\ncustomers\nBaseline\n92\nmeasured 2026-12-17\nLatest\n92\nmeasured 2026-12-17\nTarget\n60\nDirection\nDown';
test('must-fail: the review headline is not the per-use-case value', () => {
  assert.equal(sameValue(604, kpiShown(card).value), false);
});
test('must-keep: Latest of the Target KPI card equals the stored query value', () => {
  assert.deepEqual(kpiShown(card), { label: 'Latest', value: 92 });
  assert.equal(sameValue(kpiShown(card).value, 92), true);
  assert.equal(kpiFact(card, 'Target'), '60');
});
test('must-keep: Baseline is used when Latest is not measured yet', () => {
  assert.deepEqual(kpiShown('Baseline\n1,250\nLatest\nNot measured yet\nTarget\n10'), { label: 'Baseline', value: 1250 });
  assert.deepEqual(kpiShown('no card'), { label: null, value: null });
});
import { appRowVerdicts } from '../walk445_parts.mjs';
test('REQ-1398: R01 needs the Open App link and a missing App fails R03 instead of blocking it', () => {
  assert.deepEqual(appRowVerdicts(null), { R01: 'FAIL', R03: 'FAIL' });
  assert.deepEqual(appRowVerdicts('https://x/app'), { R01: 'PASS', R03: null });
});
