'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tryChatModels } = require('../lib/modelAccess');

const gatewayCall = async (method, path) => (path.includes('/anthropic/v1/models')
  ? { ok: true, status: 200, data: { data: [{ id: 'system.ai.claude-sonnet-4' }] } }
  : { ok: true, status: 200, data: { models: [] } });
const refusal = (name) => `${name} refused`;

test('REQ-475: when every ready serving endpoint refuses, a Unity Gateway model is tried', async () => {
  const asked = [];
  const got = await tryChatModels(gatewayCall, { names: ['ep-a', 'ep-b'], via: 'endpoint' }, 4, async (name) => { asked.push(name); return name.startsWith('system.ai.') ? { ok: true } : { ok: false, status: 403 }; }, refusal);
  assert.equal(got.endpoint, 'system.ai.claude-sonnet-4');
  assert.deepEqual(asked, ['ep-a', 'ep-b', 'system.ai.claude-sonnet-4']);
});

test('REQ-475: with no gateway model the first refusal is reported, and a gateway list is not retried', async () => {
  const none = async () => ({ ok: true, status: 200, data: {} });
  const got = await tryChatModels(none, { names: ['ep-a'], via: 'endpoint' }, 4, async () => ({ ok: false }), refusal);
  assert.deepEqual(got, { reason: 'ep-a refused' });
  const asked = [];
  await tryChatModels(gatewayCall, { names: ['system.ai.x'], via: 'gateway' }, 4, async (n) => { asked.push(n); return { ok: false }; }, refusal);
  assert.deepEqual(asked, ['system.ai.x']);
});
