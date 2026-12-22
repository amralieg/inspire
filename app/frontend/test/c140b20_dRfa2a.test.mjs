import test from 'node:test';
import assert from 'node:assert/strict';
import { accessControls } from '../src/lib/accessRequestText.js';

const refused = [{ full_name: 'main.s', sent: false, url: 'https://x.example/explore/data/main/s', statements: ['GRANT USE SCHEMA ON SCHEMA main.s TO me;'] }];

test('D-RFA-2A Request access stays shown after Databricks refuses, next to the page that opens in a new tab', () => {
  const c = accessControls([{ type: 'schema', full_name: 'main.s' }], refused);
  assert.equal(c.request, true);
  assert.equal(c.openPage, true);
});

test('D-RFA-2A Copy SQL is listed only for refused objects and sits under Advanced', () => {
  const c = accessControls([], [...refused, { full_name: 'main.t', sent: true, statements: ['x'] }]);
  assert.deepEqual(c.copySql, ['main.s']);
  assert.equal(c.copyUnder, 'advanced');
});

test('D-RFA-2A nothing picked and nothing refused: no request button, no page, no SQL', () => {
  assert.deepEqual(accessControls([], []), { request: false, openPage: false, copySql: [], copyUnder: 'advanced' });
});
