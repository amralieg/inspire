import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtureTables, scaleTableNames } from '../fixture.mjs';

test('REQ-793: the walk makes thousands of fixture tables, one statement each, all named in the returned list', async () => {
  const sent = [];
  const fetchImpl = async (url, init) => { sent.push(JSON.parse(init.body)); return { ok: true, status: 200, text: async () => '{}' }; };
  const names = await fixtureTables({ host: 'https://h.example.com', token: 't', warehouse: 'w1', schema: 'c.s', count: 5000, fetchImpl });
  assert.equal(names.length, 5000);
  assert.equal(new Set(sent.map((b) => b.statement)).size, 5000);
  assert.ok(sent.every((b) => b.warehouse_id === 'w1' && /^CREATE TABLE IF NOT EXISTS c\.s\.t\d{5} AS SELECT/.test(b.statement)));
  assert.deepEqual(scaleTableNames('c.s', 2), ['c.s.t00000', 'c.s.t00001']);
});

test('REQ-793: a refused statement fails the walk setup with the table name', async () => {
  await assert.rejects(fixtureTables({ host: 'https://h', token: 't', warehouse: 'w', schema: 'c.s', count: 3, fetchImpl: async () => ({ ok: false, status: 403 }) }), /c\.s\.t0000\d: HTTP 403/);
});
