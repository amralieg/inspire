// REQ-180: a metric view and a picked table that is gone are permanent states, so the wizard shows them without Try again.
// A busy or denied read stays retryable or fixable by a grant, and is not permanent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { METRIC_VIEW_REFUSAL, TYPE_CHECK_BUSY, permanentPickProblem } from '../src/lib/pickProblem.js';

const METRIC_REFUSAL = 'adb_fe_uae_01.default.order_revenue_metrics is a metric view, so go/inspire leaves it out of Data Management; pick its source table instead';
const GONE = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `amr_ali`.`sales`.`orders` cannot be found. Verify the spelling. SQLSTATE: 42P01';

test('a metric view refusal is a permanent pick problem, and the refusal pattern matches it', () => {
  assert.ok(METRIC_VIEW_REFUSAL.test(METRIC_REFUSAL));
  assert.equal(permanentPickProblem(METRIC_REFUSAL), 'metric_view');
});

test('a picked table that is gone is a permanent pick problem, whatever object the raw error names', () => {
  assert.equal(permanentPickProblem(GONE), 'missing');
  assert.equal(permanentPickProblem('Table amr_ali.sales.orders does not exist, so check that it was not renamed or dropped, or pick another one.'), '');
});

test('busy, denied and empty reads are not permanent: they stay retryable or fixable by a grant', () => {
  assert.equal(permanentPickProblem('Databricks is busy right now, so wait a minute and try again'), '');
  assert.equal(permanentPickProblem('[PERMISSION_DENIED] User does not have SELECT on Table amr_ali.sales.orders.'), '');
  assert.equal(permanentPickProblem(''), '');
  assert.equal(permanentPickProblem(undefined), '');
});

// REQ-180 (Data step): a picked table that reads no columns is dropped, renamed, or unreadable. The message names the table,
// and no Try again can change it. The backend text (unreadableTableError) must classify the same way.
const UNREADABLE = 'amr_ali.sales.orders has no columns go/inspire can read. It was dropped or renamed, or your access does not include it. '
  + 'Swap it in Edit > Data step for the table you mean.';

test('a picked table that reads no columns is a permanent pick problem, named and without Try again', () => {
  assert.equal(permanentPickProblem(UNREADABLE), 'missing');
});

test('a type check the workspace could not answer twice is retryable, never a permanent pick problem (REQ-180)', () => {
  const busy = 'go/inspire could not check the type of main.s.orders right now, so the table cannot be read yet. The workspace did not answer; check again.';
  assert.ok(TYPE_CHECK_BUSY.test(busy));
  assert.equal(permanentPickProblem(busy), '');
});

import fs from 'node:fs';

const NEUTRAL_VIEW = 'cat_a.default.sales_metrics is a metric view, so go/inspire leaves it out of Data Management; pick its source table instead';
const NEUTRAL_GONE = 'The catalog cat_a does not exist or go/inspire cannot see it, so cat_a.sales.items cannot be searched. Pick a table that exists.';

test('neutral names: a metric view and a gone catalog are permanent, and the error names the picked table (REQ-180)', () => {
  assert.equal(permanentPickProblem(NEUTRAL_VIEW), 'metric_view');
  assert.equal(permanentPickProblem(NEUTRAL_GONE), 'missing');
  assert.doesNotMatch(NEUTRAL_GONE, /information_schema/);
});

test('the Data Filters search shows a permanent pick problem as a neutral note with no Try again (REQ-180)', () => {
  const ui = fs.readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8');
  assert.match(ui, /import \{[^}]*permanentPickProblem[^}]*\} from '..\/lib\/pickProblem'/);
  assert.match(ui, /permanentPickProblem\(answer\.error\)\s*\n?\s*\? <PlainMessage role="status"[^\n]*text-text-secondary/);
  assert.match(ui, /\{!permanentPickProblem\(answer\.error\) && <button[^\n]*Try again<\/button>\}/);
});

import { searchScopeOf } from '../src/lib/tableScope.js';

test('the column search reads only the picked tables the panel lists, never a metric view or a dead source (REQ-180)', () => {
  const scope = { catalogs: ['c1'], schemas: ['c1.s'], tables: ['c.default.order_revenue_metrics', 'c.sales.orders', 'c.default.t'] };
  const got = searchScopeOf(scope, ['C.default.t']);
  assert.deepEqual(got, { catalogs: ['c1'], schemas: ['c1.s'], tables: ['c.default.t'] });
  assert.deepEqual(searchScopeOf(scope, []).tables, []);
  assert.deepEqual(searchScopeOf(undefined, undefined), { tables: [] });
});

test('the Data Filters search posts the scope restricted to the listed tables (REQ-180)', () => {
  const ui = fs.readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8');
  assert.match(ui, /searchScopeOf\(scope, tables\)/);
  assert.match(ui, /scopeNow\.current = searchScope/);
  assert.match(ui, /JSON\.stringify\(searchScope\)/);
});
