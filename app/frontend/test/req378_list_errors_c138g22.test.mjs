import test from 'node:test';
import assert from 'node:assert/strict';
import { listErrorLines } from '../src/lib/tableUsability.js';

// REQ-378: a column search over 216 schemas that all fail for one reason shows that reason once, not once per row.
test('REQ-378: 216 failed listings with one reason name it once; a different reason is named too; listings that worked add nothing', () => {
  const lost = 'Inspire lost its connection to Databricks, so try again in a minute.';
  const listed = Object.fromEntries(Array.from({ length: 216 }, (_, i) => [`main.s${i}`, i === 7 ? { tables: ['main.s7.t'] } : { tables: [], error: lost }]));
  assert.deepEqual(listErrorLines(listed, {}), [lost]);
  assert.deepEqual(listErrorLines(listed, { main: { error: 'go/inspire could not list the schemas of main.' } }), [lost, 'go/inspire could not list the schemas of main.']);
  assert.deepEqual(listErrorLines({ 'main.a': { tables: ['main.a.t'] } }, { main: { schemas: ['a'] } }), []);
  assert.deepEqual(listErrorLines(undefined, undefined), []);
});
