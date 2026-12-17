'use strict';
// REQ-1396: a signed-in user without Edit on the installer's notebooks still starts demo data.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { publishOrReuse, agentFilePath } = require('../lib/agentPublish');
const { APP_DIR } = require('../lib/appPaths');

const resp = (ok, body) => ({ ok, status: ok ? 200 : 403, text: async () => JSON.stringify(body), json: async () => body });
const denied = resp(false, { error_code: 'PERMISSION_DENIED', message: 'Missing required permissions [Edit]' });
// The workspace copy of each notebook: this build's bytes, or the same notebook pinning another lib (an older build).
const bundled = (n) => fs.readFileSync(agentFilePath(APP_DIR, `${n}.ipynb`));
const exported = (stale) => (n) => {
  const text = bundled(n).toString('utf8');
  const nb = JSON.parse(text);
  if (stale) for (const c of nb.cells) c.source = [].concat(c.source || []).map((l) => l.replace(/^(INSPIRE_LIB_SHA256 = ")[0-9a-f]{64}"/, `$1${'0'.repeat(64)}"`));
  return Buffer.from(JSON.stringify(nb)).toString('base64');
};
const mkFetch = (existsType, stale = false) => async (h, t, url) => {
  if (url.includes('/export')) return resp(true, { content: exported(stale)(/inspire_(discover|generate)/.exec(url)[0]) });
  if (url.includes('get-status')) return existsType ? resp(true, { object_type: existsType }) : resp(false, { error_code: 'RESOURCE_DOES_NOT_EXIST' });
  if (url.includes('mkdirs')) return resp(true, {});
  return denied;
};
const args = (existsType, explicit, stale) => ({ dbFetch: mkFetch(existsType, stale), host: 'h', token: 't', folder: '/Shared/inspire-ai', explicit });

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
test('c97-d the published notebook is another build and the caller lacks Edit: refused, naming Edit, never reused', async () => {
  await assert.rejects(publishOrReuse(args('NOTEBOOK', false, true)), (e) => /Edit/.test(e.message) && /not this build/.test(e.message));
});
test('c97-e same build and no Edit reuses and launches (must keep)', async () => {
  const r = await publishOrReuse(args('NOTEBOOK', false, false));
  assert.strictEqual(r.reused, true);
});
test('c97-f a non-denial failure whose text holds 403 is not turned into a reuse', async () => {
  const f = async (h, t, url) => (url.includes('get-status') ? resp(true, { object_type: 'NOTEBOOK' }) : url.includes('mkdirs') ? resp(true, {}) : { ok: false, status: 500, text: async () => 'boom /Shared/403/x' });
  await assert.rejects(publishOrReuse({ dbFetch: f, host: 'h', token: 't', folder: '/Shared/403' }), /boom/);
});
