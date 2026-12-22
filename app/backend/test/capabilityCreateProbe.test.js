const test = require('node:test');
const assert = require('node:assert/strict');
const { createCapabilityCheck } = require('../lib/capabilityCheck');

const BUILDER = 'builder-app-id';
const stub = (status) => {
  const paths = [];
  const get = async (path) => {
    paths.push(path);
    if (path.includes('/scim/v2/Me')) return { ok: true, status: 200, data: { applicationId: 'app-sp', displayName: 'the App' } };
    if (path.includes('/scim/v2/ServicePrincipals')) return { ok: true, status: 200, data: { Resources: [{ id: '55', applicationId: BUILDER, displayName: 'the builder' }] } };
    if (path.includes('/jobs/list') || path.includes('/api/2.0/apps')) return { ok: status === 200, status, data: {} };
    return { ok: true, status: 200, data: { access_control_list: [{ user_name: BUILDER, all_permissions: [{ permission_level: 'CAN_MANAGE' }] }] } };
  };
  return { get, paths };
};
const kindsOf = (list) => Object.fromEntries(list.map((c) => [c.kind, c]));

test('job and app create rights are probed against the jobs and apps endpoints and answer true when allowed', async () => {
  const { get, paths } = stub(200);
  const k = kindsOf(await createCapabilityCheck()({ host: 'h1', get, builderId: BUILDER, warehouseId: 'wh1', kinds: ['app'] }));
  assert.ok(paths.includes('/api/2.1/jobs/list?limit=1'));
  assert.ok(paths.includes('/api/2.0/apps?page_size=1'));
  assert.equal(k.create_job.ok, true);
  assert.equal(k.app.ok, true);
});

test('a denied job and app create answers false naming the identity and the missing right', async () => {
  const { get } = stub(403);
  const k = kindsOf(await createCapabilityCheck()({ host: 'h2', get, builderId: BUILDER, warehouseId: 'wh1', kinds: ['app'] }));
  assert.equal(k.create_job.ok, false);
  assert.equal(k.app.ok, false);
  assert.match(k.create_job.text, /the builder lacks permission to create jobs/);
  assert.match(k.app.text, /the builder lacks permission to create Apps/);
});
