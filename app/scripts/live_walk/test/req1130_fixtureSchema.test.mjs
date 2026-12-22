import test from 'node:test'; import assert from 'node:assert/strict';
import { fixtureSchema, fixtureSchemaName } from '../fixture.mjs';

const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });

test('REQ-1130: the walk fixture is a schema inside an existing catalog, never a new catalog', async () => {
  const calls = [];
  const fetchImpl = async (url, o) => { calls.push([new URL(url).pathname, JSON.parse(o.body)]); return reply(200, {}); };
  const full = await fixtureSchema({ host: 'https://h', token: 't', catalog: 'main', stamp: 'ab1', fetchImpl });
  assert.equal(full, 'main.walk_fixture_ab1');
  assert.deepEqual(calls, [['/api/2.1/unity-catalog/schemas', { name: 'walk_fixture_ab1', catalog_name: 'main' }]]);
});

test('REQ-1130: an existing schema is reused, any other refusal stops red, a missing catalog is named', async () => {
  const exists = async () => reply(409, { message: 'Schema already exists' });
  assert.equal(await fixtureSchema({ host: 'https://h', token: 't', catalog: 'c', stamp: 'x', fetchImpl: exists }), 'c.walk_fixture_x');
  const refused = async () => reply(403, { message: 'no CREATE SCHEMA' });
  await assert.rejects(fixtureSchema({ host: 'https://h', token: 't', catalog: 'c', stamp: 'x', fetchImpl: refused }), /HTTP 403/);
  await assert.rejects(fixtureSchema({ host: 'https://h', token: 't', stamp: 'x' }), /catalog limit/);
  assert.equal(fixtureSchemaName('A-b!'), 'walk_fixture_ab');
});
