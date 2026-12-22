const test = require('node:test');
const assert = require('node:assert/strict');
const { planModelAccess, selfCheckRecord, MODEL_STOP_STEPS } = require('../lib/modelAccess');

const PRINCIPAL = '11111111-2222-3333-4444-555555555555';

function gatewayWorld(chatStatus) {
  const calls = [];
  const call = async (method, path, body) => {
    calls.push({ method, path, model: body && body.model });
    if (method === 'GET' && path === '/api/2.0/serving-endpoints') return { ok: true, status: 200, data: { endpoints: [] } };
    if (method === 'GET' && path === '/ai-gateway/codex/v1/models') return { ok: true, status: 200, data: { models: [{ slug: 'claude-sonnet-4-6' }] } };
    if (method === 'POST') {
      if (chatStatus === 200) return { ok: true, status: 200, data: { choices: [{ message: { content: 'OK' } }] } };
      return { ok: false, status: chatStatus, data: { message: 'refused' } };
    }
    return { ok: false, status: 404, data: {} };
  };
  return { call, calls };
}

test('D-INSTALL-2A: a gateway model the App may not call stops the install with the admin step, not a pass on the listing', async () => {
  const world = gatewayWorld(403);
  const record = selfCheckRecord(await planModelAccess({ call: world.call, principal: PRINCIPAL }), PRINCIPAL);
  assert.equal(record.blocked, true, JSON.stringify(record));
  assert.equal(record.callable, null);
  assert.equal(record.setup, 'denied');
  assert.deepEqual(record.steps, MODEL_STOP_STEPS.denied.map((s) => s.replace('<principal>', PRINCIPAL)));
});

test('D-INSTALL-2A: the gateway model is confirmed only by a live chat call on the route and name the run uses', async () => {
  const world = gatewayWorld(200);
  const record = selfCheckRecord(await planModelAccess({ call: world.call, principal: PRINCIPAL }), PRINCIPAL);
  assert.equal(record.blocked, false);
  assert.equal(record.callable, 'claude-sonnet-4-6');
  assert.equal(record.setup, 'gateway-only');
  const posts = world.calls.filter((c) => c.method === 'POST');
  assert.deepEqual(posts.map((c) => c.path), ['/serving-endpoints/claude-sonnet-4-6/invocations']);
});

test('D-INSTALL-2A: a gateway model that answers a rate limit confirms nothing and does not block', async () => {
  const world = gatewayWorld(429);
  const record = selfCheckRecord(await planModelAccess({ call: world.call, principal: PRINCIPAL }), PRINCIPAL);
  assert.equal(record.blocked, false);
  assert.equal(record.callable, null);
  assert.equal(record.setup, 'rate limit');
  assert.deepEqual(record.limited, ['claude-sonnet-4-6']);
});
