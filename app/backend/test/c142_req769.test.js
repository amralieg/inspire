const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');

const COLUMNS = [
  { column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 },
  { column_name: 'amount', data_type: 'DOUBLE', ordinal_position: 3 }, { column_name: 'qty', data_type: 'INT', ordinal_position: 4 },
];

test('the plan prompt gives the model the record count and the kinds of data and asks for a formula over them', () => {
  const [system, user] = VCP.planMessages({ table: 'c.s.t', columns: COLUMNS, rows: 1200 });
  assert.match(user.content, /Rows: 1,200/);
  assert.match(user.content, /Kinds of data: 2 numeric, 1 date, 1 text or other columns/);
  assert.match(system.content, /formula over what was read/);
});
