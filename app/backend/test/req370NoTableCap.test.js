const test = require('node:test');
const assert = require('node:assert/strict');
const { columnSearchStatements } = require('../lib/dataManagement');

// REQ-370 (1) (Amr): a whole-catalog pick of 500+ tables searches every column with one read per search; Inspire reads no 40-table cap.
// Must-keep: a 550-table pick sends all 550 tables to the one statement, and a whole catalog sends no table at all.
// Must-fail (planted): cutting the table list to 40 loses tables 41-550, so the search would miss their columns.
test('REQ-370: every one of 550 picked tables is in the one statement (no 40-table cap), and a whole catalog names no table', () => {
  const tables = Array.from({ length: 550 }, (_, i) => `main.s.t${i}`);
  const [narrow, ...rest] = columnSearchStatements({ catalogs: [], schemas: [], tables }, 'brand');
  assert.equal(rest.length, 0, 'one statement for the catalog');
  const sent = narrow.statement.parameters.filter((p) => p.name.startsWith('tt')).map((p) => p.value);
  assert.equal(sent.length, 550, 'all 550 tables are searched');
  assert.ok(sent.includes('t549') && sent.includes('t40'), 'a table past the 40th is searched');
  const [whole] = columnSearchStatements({ catalogs: ['main'], schemas: [], tables: [] }, 'brand');
  assert.deepEqual(whole.statement.parameters.map((p) => p.name), ['q'], 'a whole catalog sends the search text only');
});
