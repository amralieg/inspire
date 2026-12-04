// RC7W-W3-05: the Overview footnote counts the same use cases as the Start card and Review: a card merged into another is not counted.
const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const T = '`c`.`s`.`__inspire_usecases`';
test('tablesSql leaves merged cards out, one run and the list form', () => {
  assert.match(VT.tablesSql(T, '42'), /WHERE session_id = 42 AND COALESCE\(merged_into, ''\) = ''$/);
  assert.match(VT.tablesSql(T, ['42', '43']), /IN \(.*\) AND COALESCE\(merged_into, ''\) = ''$/);
});

// REQ-UPG-01 (RC7-UPG-02): a v1.6.0 use case table has no merged_into column; the run reads must still return rows.
test('readTables falls back to the table columns when merged_into is missing', async () => {
  const sent = [];
  const run = async (sql) => {
    sent.push(sql);
    if (/^DESCRIBE/.test(sql)) return [{ col_name: 'session_id' }, { col_name: 'id' }, { col_name: 'primary_table' }];
    if (/merged_into/.test(sql)) throw new Error('[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column `merged_into` cannot be resolved. Did you mean roi, statement');
    return [{ id: 'A', primary_table: 'c.s.t' }];
  };
  assert.deepEqual(await VT.readTables(run, T, '42'), [{ id: 'A', primary_table: 'c.s.t' }]);
  assert.ok(!/merged_into/.test(sent[sent.length - 1]));
  await assert.rejects(VT.readTables(async () => { throw new Error('boom'); }, T, '42'), /boom/);
});
