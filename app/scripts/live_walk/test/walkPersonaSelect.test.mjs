import test from 'node:test'; import assert from 'node:assert/strict';
import { grantPersonaSelect } from '../fixture.mjs';

const TABLES = ['main.sch.a', 'main.sch.b'];
function fakeSql(failOn = '') {
  const statements = [];
  const fetchImpl = async (url, opts = {}) => {
    const body = JSON.parse(opts.body);
    statements.push(body.statement);
    const bad = failOn && body.statement.includes(failOn);
    const j = { status: bad ? { state: 'FAILED', error: { message: 'PERMISSION_DENIED' } } : { state: 'SUCCEEDED' } };
    return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) };
  };
  return { statements, fetchImpl };
}

test('REQ-1142: the walk setup grants the persona SELECT on every --tables table before the walk starts', async () => {
  const w = fakeSql();
  const r = await grantPersonaSelect({ host: 'https://h.example', token: 't', warehouseId: 'wh', persona: 'walk-persona', tables: TABLES, fetchImpl: w.fetchImpl });
  assert.deepEqual(w.statements, TABLES.map((t) => `GRANT SELECT ON TABLE ${t} TO \`walk-persona\``));
  assert.deepEqual(r.granted, TABLES);
});

test('REQ-1142: a refused grant stops the walk red with the workspace answer, naming the table', async () => {
  const w = fakeSql('main.sch.b');
  await assert.rejects(() => grantPersonaSelect({ host: 'https://h.example', token: 't', warehouseId: 'wh', persona: 'p', tables: TABLES, fetchImpl: w.fetchImpl }), /main\.sch\.b.*PERMISSION_DENIED/);
});

test('REQ-1142: no persona or no warehouse is an error, never a silent skip', async () => {
  await assert.rejects(() => grantPersonaSelect({ tables: TABLES }), /--persona/);
});
