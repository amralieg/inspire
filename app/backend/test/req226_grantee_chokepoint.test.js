const test = require('node:test');
const assert = require('node:assert/strict');
const { permissionRequired, appReadPermissions } = require('../lib/permissions');

const GRANT = (to) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`t\` TO \`${to}\``;

test('REQ-226: a grant addressed to the admins group never reaches the dialog; the App identity grant stays', () => {
  const p = permissionRequired({ statements: [GRANT('admins'), GRANT(' Admins '), GRANT('app-id-1')], principal: 'app-id-1' });
  assert.deepEqual(p.statements, [GRANT('app-id-1')]);
  assert.equal(p.principal, 'app-id-1');
});

test('REQ-226: a dialog whose only grantee is admins is not offered, and admins is never the named principal', () => {
  assert.equal(permissionRequired({ statements: [GRANT('admins')], principal: 'admins' }), null);
  const p = permissionRequired({ statements: [GRANT('app-id-1')], principal: 'admins' });
  assert.equal(p.principal, '');
  assert.doesNotMatch(JSON.stringify(p), /admins/i);
});

test('REQ-226: the App read dialog built from an offer that names admins drops it', () => {
  const found = { app_unreadable: { tables: [{ table: 'c.s.t' }], app: { id: 'app-id-1', name: 'admins' }, grants: [GRANT('admins'), GRANT('app-id-1')] } };
  const { permissions } = appReadPermissions(found, 'app-id-1');
  assert.equal(permissions.length, 1);
  assert.deepEqual(permissions[0].statements, [GRANT('app-id-1')]);
  assert.notEqual(permissions[0].principal.toLowerCase(), 'admins');
});
