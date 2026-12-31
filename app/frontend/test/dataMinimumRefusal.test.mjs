// REQ-255 (DECIDED 1 Dec 2026: Amr's original ask, refuse up front when the data minimum is not met; undoes RC5-BLD-01 "you can still go on")
// and REQ-256 (source refusal wording). One verdict on every step: the same refusal, and Build is blocked.
// Fail before (7a60eef90): the note said "you can still go on", dataMinimumBlocks did not exist and Build stayed enabled.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../src/lib/implementWizard.js';

const { tooFewRowsText, SOURCE_REFUSED_REASON } = W;

const forecast17 = { row_count: 3333, period_count: 17, minimum_rows: 60, skipped: false };

test('a forecast with 17 distinct dates against a 60 minimum is refused up front: both numbers, the way forward, never "you can still go on"', () => {
  const text = tooFewRowsText(forecast17);
  assert.match(text, /17 distinct dates/);
  assert.match(text, /at least 60/);
  assert.match(text, /cannot be built|Build is blocked/i);
  assert.match(text, /coarser period|more history/);
  assert.doesNotMatch(text, /you can still go on/i);
  assert.equal(typeof W.dataMinimumBlocks, 'function', 'one helper turns the shortfall into a block');
  assert.equal(W.dataMinimumBlocks(forecast17), true);
  assert.equal(W.dataMinimumRefusalText, undefined, 'one wording on every step, no second text for the last step');
});

test('a kind that counts rows is refused below its minimum; enough dates, an unchecked count, an empty source or no minimum are never refused', () => {
  assert.match(tooFewRowsText({ row_count: 40, minimum_rows: 100 }), /40 rows/);
  assert.equal(W.dataMinimumBlocks?.({ row_count: 40, minimum_rows: 100 }), true);
  for (const ok of [{ row_count: 70, period_count: 61, minimum_rows: 60 }, { skipped: true, unchecked: 'could not count', minimum_rows: 60 }, null, { row_count: 0, period_count: 0, minimum_rows: 60 }]) {
    assert.equal(tooFewRowsText(ok), '');
    assert.equal(W.dataMinimumBlocks?.(ok), false, JSON.stringify(ok));
  }
});

test('the wizard disables Build while the data minimum is not met', () => {
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /dataMinimumBlocks\(/, 'ImplementWizard calls dataMinimumBlocks');
  assert.doesNotMatch(src, /you can still go on/i);
});

test('REQ-256: a samples.* source never refuses the build (it cannot be granted on, the build copies it); a real unreadable table still does', () => {
  const sample = { text: 'x', tables: ['samples.nyctaxi.trips'], builtin: ['samples.nyctaxi.trips'] };
  assert.equal(W.accessVerdictOf({ preflight: { checks: { sources: { ok: true } } }, unread: sample }), 'ok');
  assert.notEqual(W.accessVerdictOf({ unread: sample }), 'refused');
  const mixed = { text: 'x', tables: ['samples.nyctaxi.trips', 'main.s.orders'], builtin: ['samples.nyctaxi.trips'] };
  assert.equal(W.accessVerdictOf({ unread: mixed }), 'refused');
  assert.match(SOURCE_REFUSED_REASON, /Grant access first/);
});

// D-AMR-04 (C47-WALK-B1): short history blocks Build with the one sentence the readiness route returns.
test('REQ-C47-002: a readiness that carries a history reason blocks Build and shows that sentence; the need is read from the spec', () => {
  const reason = 'This use case needs 6 months of history, the data has 17 days. Build is blocked. To go on, use a source with more history.';
  const short = { row_count: 3333, history_reason: reason, skipped: false };
  assert.equal(W.dataMinimumBlocks(short), true);
  assert.equal(tooFewRowsText(short), reason);
  assert.equal(W.dataMinimumBlocks({ row_count: 3333, skipped: false }), false);
  assert.deepEqual(W.historyNeedOf({ config: { widgets: { min_periods: '6', period_grain: 'month' } } }), { periods: 6, grain: 'month' });
  assert.equal(W.historyNeedOf({ config: { widgets: {} } }), undefined);
});

test('REQ-255 guard: a forecast below its data minimum is blocked, and the status never blames a stop outside Inspire', () => {
  const shortfall = { row_count: 3333, period_count: 17, minimum_rows: 60, skipped: false };
  assert.equal(W.dataMinimumBlocks(shortfall), true);
  assert.match(W.tooFewRowsText(shortfall), /17 distinct dates.*at least 60/s);
  assert.doesNotMatch(W.tooFewRowsText(shortfall), /stopped outside Inspire/i);
});

// REQ-255 (m255r9 live walk): a forecast opened on the defaults has no person-picked event_date role, so the readiness
// count had no date column, never counted periods, and the 17-date table was not refused. The profiled time column is the fallback.
test('REQ-255: a forecast with no chosen event date counts periods on the profiled time column; a person-picked date still wins', () => {
  const uc = { primary_table: 'cat.sch.daily_returns' };
  const spec = { data: { tables: {}, column_roles: {}, filters: [], window: {} } };
  const scope = W.readinessScope(spec, uc, {}, 'demand_date');
  assert.equal(scope.window.column, 'demand_date');
  assert.deepEqual(W.scopeNarrowing(scope), [], 'a column with no start or end narrows nothing');
  assert.equal(W.readinessScope(spec, uc, {}).window.column, undefined, 'no fallback, no column (other techniques)');
  const picked = { data: { ...spec.data, column_roles: { event_date: 'cat.sch.daily_returns.order_date' } } };
  assert.equal(W.readinessScope(picked, uc, {}, 'demand_date').window.column, 'order_date');
});

test('REQ-255: the wizard passes the profiled time column to readinessScope for a forecast only', () => {
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  const calls = src.match(/readinessScope\([^)]*\)/g) || [];
  assert.equal(calls.length, 2);
  for (const c of calls) assert.match(c, /forecastDateFallback/, c);
});

test('REQ-256: the build copies a samples.* source before the source check, so a built-in sample is never a "Grant access first" refusal', () => {
  const routes = readFileSync(new URL('../../backend/implementRoutes.js', import.meta.url), 'utf8');
  const access = readFileSync(new URL('../../backend/lib/sourceAccess.js', import.meta.url), 'utf8');
  const copy = routes.indexOf('await copySamples(req, warehouseId, chosen, I.useCaseTables(useCase))');
  const check = routes.indexOf('await sourceCheckOf(req, warehouseId, useCase, copied, history)');
  assert.ok(copy > 0 && check > copy, 'the submit route copies samples, then checks the copied spec');
  assert.match(access, /CREATE TABLE IF NOT EXISTS \$\{I\.quoteTable\(copy\)\} AS SELECT \* FROM \$\{I\.quoteTable\(chosen\)\}/, 'the copy is a CREATE TABLE ... AS SELECT from the samples source');
  assert.match(access, /tables\[original\] = copy;/, 'the source is repointed to the copy');
});
