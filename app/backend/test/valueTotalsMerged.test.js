// RC7W-W3-05: the Overview footnote counts the same use cases as the Start card and Review: a card merged into another is not counted.
const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const T = '`c`.`s`.`__inspire_usecases`';
test('tablesSql leaves merged cards out, one run and the list form', () => {
  assert.match(VT.tablesSql(T, '42'), /WHERE session_id = 42 AND COALESCE\(merged_into, ''\) = ''$/);
  assert.match(VT.tablesSql(T, ['42', '43']), /IN \(.*\) AND COALESCE\(merged_into, ''\) = ''$/);
});
