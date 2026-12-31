const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { permissionFor } = require('../lib/permissionError');

const busUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'permissionBus.js')).href;
const DENIED = "[PERMISSION_DENIED] User does not have USE SCHEMA on Schema 'cat.sch'.";

// REQ-226: the Permission Required dialog names the identity the GRANT targets (the App identity or the person), never the "admins" group.
test('REQ-226 must-keep: the dialog heading and every GRANT name the App identity, and "admins" appears nowhere', async () => {
  const { grantAsk, copyText } = await import(busUrl);
  const p = permissionFor(DENIED, 'app-identity-1');
  assert.equal(grantAsk(p), 'For app-identity-1');
  assert.ok(p.statements.length > 0 && p.statements.every((s) => s.endsWith('TO `app-identity-1`')), p.statements.join('\n'));
  assert.doesNotMatch(`${grantAsk(p)}\n${copyText([p])}`, /\badmins\b/i);
});

test('REQ-226 must-fail: a grant list with no principal is labelled "For your admin" and a blank grantee yields no grant at all', async () => {
  const { grantAsk } = await import(busUrl);
  assert.equal(grantAsk({ statements: ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `x`'] }), 'For your admin');
  assert.equal(permissionFor(DENIED, ''), null);
});
