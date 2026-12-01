// REQ-612: the describe-focus proposals keep only values the column holds; a description with no match gives no filters.
const test = require('node:test');
const assert = require('node:assert/strict');
const DF = require('../lib/dataFocus');

const reply = (o) => ({ data: { choices: [{ message: { content: JSON.stringify(o) } }] } });
const base = (answer) => ({
  description: 'only the first group', tables: ['c.s.t'],
  readColumns: async () => [{ column_name: 'brand', data_type: 'STRING', comment: '' }, { column_name: 'n', data_type: 'INT' }],
  readValues: async () => ['Alpha', 'Beta', 'Gamma', 'Delta'],
  ask: async () => ({ got: answer }),
});

test('a value the model names that is not in the column is dropped', async () => {
  const got = await DF.proposeFocus(base(reply({ filters: [{ table: 'c.s.t', column: 'brand', values: ['alpha', 'Zeta'], why: 'w' }], label: 'Alpha' })));
  assert.deepEqual(got.filters[0].values, ['Alpha']);
  assert.equal(got.filters[0].op, '=');
});
test('a description with no match gives an empty list', async () => {
  const got = await DF.proposeFocus(base(reply({ filters: [{ table: 'c.s.t', column: 'brand', values: ['Zeta'] }], label: 'Zeta' })));
  assert.deepEqual(got.filters, []);
  assert.equal(got.label, '');
});
