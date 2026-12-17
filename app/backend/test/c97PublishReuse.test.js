'use strict';
// REQ-1396: a signed-in user without Edit on the installer's notebooks still starts demo data.
const test = require('node:test');
const assert = require('node:assert');
const { publishOrReuse } = require('../lib/agentPublish');

const resp = (ok, body) => ({ ok, status: ok ? 200 : 403, text: async () => JSON.stringify(body), json: async () => body });
const denied = resp(false, { error_code: 'PERMISSION_DENIED', message: 'Missing required permissions [Edit]' });
const mkFetch = (existsType) => async (h, t, url) => {
  if (url.includes('get-status')) return existsType ? resp(true, { object_type: existsType }) : resp(false, { error_code: 'RESOURCE_DOES_NOT_EXIST' });
  if (url.includes('mkdirs')) return resp(true, {});
  return denied;
};
const args = (existsType, explicit) => ({ dbFetch: mkFetch(existsType), host: 'h', token: 't', folder: '/Shared/inspire-ai', explicit });

test('c97-a permission denied on a sig-driven publish reuses the existing notebook', async () => {
  const r = await publishOrReuse(args('NOTEBOOK', false));
  assert.strictEqual(r.reused, true);
  assert.strictEqual(r.path, '/Shared/inspire-ai/inspire_discover');
});
test('c97-b an explicit republish still surfaces the denial', async () => {
  await assert.rejects(publishOrReuse(args('NOTEBOOK', true)), /PERMISSION_DENIED/);
});
test('c97-c denied with no notebook present still fails', async () => {
  await assert.rejects(publishOrReuse(args(null, false)), /PERMISSION_DENIED/);
});
