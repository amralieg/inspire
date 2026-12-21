// REQ-242: a samples.* table is read through a copy; the copy keeps the Data Filters and the filter label of the sample.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chosenTableScopes } from '../src/lib/tableScope.js';

const SAMPLE = 'samples.demo.items';
const COPY = 'main.results.demo_items_copy';
const scope = { columns: ['item_id', 'brand'], rows: [{ column: 'brand', op: '=', values: ['Northwind'] }], use_case_label: 'Northwind' };

test('the copy of a sample is read with the sample\'s filters and label (carried scope)', () => {
  const got = chosenTableScopes({ tables: { [SAMPLE]: COPY } }, { [SAMPLE]: scope });
  assert.deepEqual(got[COPY], scope);
  assert.deepEqual(got[SAMPLE], scope, 'the sample key stays');
});

test('a Data step choice is honoured and aliased; the copy\'s own scope wins; no copies changes nothing', () => {
  const chosen = { [SAMPLE]: { columns: ['item_id'], rows: [] } };
  assert.deepEqual(chosenTableScopes({ table_scope: chosen, tables: { [SAMPLE]: COPY } }, { [SAMPLE]: scope })[COPY], chosen[SAMPLE]);
  const own = { columns: ['brand'], rows: [] };
  assert.deepEqual(chosenTableScopes({ tables: { [SAMPLE]: COPY } }, { [SAMPLE]: scope, [COPY]: own })[COPY], own);
  assert.deepEqual(chosenTableScopes({}, { [SAMPLE]: scope }), { [SAMPLE]: scope });
  assert.deepEqual(chosenTableScopes(undefined, undefined), {});
});
