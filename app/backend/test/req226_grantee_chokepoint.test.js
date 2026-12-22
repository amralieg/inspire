const test = require('node:test');
const assert = require('node:assert/strict');
const { permissionRequired, appReadPermissions } = require('../lib/permissions');

const GRANT = (to) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`t\` TO \`${to}\``;
const offerOf = (grants, app = { id: 'app-id-1', name: 'inspire-app' }) => ({ app_unreadable: { tables: [{ table: 'c.s.t' }], app, grants } });

test('REQ-226: the App read dialog keeps only grants to the App identity, whatever other group or person the offer names', () => {
  for (const other of ['admins', ' Admins ', 'data-owners', 'finance_owners', 'someone@example.com', 'users']) {
    const { permissions } = appReadPermissions(offerOf([GRANT(other), GRANT('app-id-1')]), 'app-id-1');
    assert.equal(permissions.length, 1, other);
    assert.deepEqual(permissions[0].statements, [GRANT('app-id-1')], other);
    assert.equal(permissions[0].principal, 'inspire-app');
    assert.doesNotMatch(JSON.stringify(permissions[0]), new RegExp(other.trim().replace(/[.@]/g, '.'), 'i'));
  }
});

test('REQ-226: an offer whose only grantee is an owner group still guides the person, with a warning and no group named', () => {
  for (const other of ['admins', 'data-owners']) {
    const { permissions, warnings } = appReadPermissions(offerOf([GRANT(other)]), 'app-id-1');
    assert.deepEqual(permissions, []);
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0].length > 0);
    assert.doesNotMatch(warnings[0], new RegExp(other, 'i'));
  }
});

test('REQ-226: the chokepoint no longer special-cases a group name; what a caller derives for its own principal is kept', () => {
  const p = permissionRequired({ statements: [GRANT('app-id-1')], principal: 'app-id-1' });
  assert.deepEqual(p.statements, [GRANT('app-id-1')]);
  assert.equal(p.principal, 'app-id-1');
  assert.equal(permissionRequired({ statements: [], principal: 'app-id-1' }), null);
});
