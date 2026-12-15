'use strict';
// C88-WALKSTART3: a fresh App (no publish signature) re-imports as its own principal, which only has CAN_READ on the installer's folder.
const test = require('node:test');
const assert = require('node:assert');
const { publishOrKeepExisting } = require('../lib/agentPublish');

const denied = async () => { throw new Error('Publish failed for /x/inspire_discover: {"error_code":"PERMISSION_DENIED"}'); };

test('a refused self-chosen re-import keeps the installed notebook', async () => {
  assert.deepEqual(await publishOrKeepExisting({ publish: denied, findExisting: async () => '/x/inspire_discover', callerForced: false }), { path: '/x/inspire_discover', kept: true });
  assert.deepEqual(await publishOrKeepExisting({ publish: async () => ({ path: '/y' }), findExisting: async () => '/x', callerForced: false }), { path: '/y' });
});

test('a forced re-import, a missing notebook and other errors still fail', async () => {
  await assert.rejects(publishOrKeepExisting({ publish: denied, findExisting: async () => '/x', callerForced: true }), /PERMISSION_DENIED/);
  await assert.rejects(publishOrKeepExisting({ publish: denied, findExisting: async () => null, callerForced: false }), /PERMISSION_DENIED/);
  await assert.rejects(publishOrKeepExisting({ publish: async () => { throw new Error('boom'); }, findExisting: async () => '/x', callerForced: false }), /boom/);
});
