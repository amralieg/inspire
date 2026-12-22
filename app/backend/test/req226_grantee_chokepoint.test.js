const test = require('node:test');
const assert = require('node:assert/strict');
const { permissionRequired, appReadPermissions } = require('../lib/permissions');
const I = require('../lib/inspireImplement');

const GRANT = (to) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`t\` TO \`${to}\``;
const offerOf = (grants, app = { id: 'app-id-1', name: 'inspire-app' }) => ({ app_unreadable: { tables: [{ table: 'c.s.t' }], app, grants } });

test('REQ-226: the App read dialog keeps only grants to the App identity, whatever other group or person the offer names', () => {
  for (const other of ['admins', ' Admins ', 'data-owners', 'finance_owners', 'someone@example.com', 'users']) {
    const { permissions } = appReadPermissions(offerOf([GRANT(other), GRANT('app-id-1')]), 'app-id-1');
    assert.equal(permissions.length, 1, other);
    assert.deepEqual(permissions[0].statements, [GRANT('app-id-1')], other);
    assert.equal(permissions[0].principal, 'inspire-app');
    assert.equal(permissions[0].principal_name, 'inspire-app');
    assert.doesNotMatch(JSON.stringify(permissions[0]), new RegExp(other.trim().replace(/[.@]/g, '.'), 'i'));
  }
});

test('REQ-226: an offer whose only grantee is an owner group still shows the grant the App needs, to the App identity, naming no group', () => {
  for (const other of ['admins', 'data-owners']) {
    const { permissions, warnings } = appReadPermissions(offerOf([GRANT(other)]), 'app-id-1');
    assert.deepEqual(warnings, []);
    assert.equal(permissions.length, 1);
    assert.deepEqual(permissions[0].statements, [GRANT('app-id-1')]);
    assert.equal(permissions[0].principal, 'inspire-app');
    assert.doesNotMatch(JSON.stringify(permissions[0]), new RegExp(other, 'i'));
  }
  assert.equal(appReadPermissions(offerOf([]), 'app-id-1').permissions.length, 0);
});

test('REQ-226: a grant addressed to another principal than the dialog\'s never reaches it; the App identity grant stays', () => {
  const p = permissionRequired({ statements: [GRANT('admins'), GRANT(' Admins '), GRANT('data-owners'), GRANT('app-id-1')], principal: 'app-id-1', grantee: 'app-id-1' });
  assert.deepEqual(p.statements, [GRANT('app-id-1')]);
  assert.equal(p.principal, 'app-id-1');
});

test('REQ-226: statements are filtered by the grantee only when one is given, and the principal stays as passed', () => {
  for (const owner of ['admins', 'data-owners']) {
    const p = permissionRequired({ statements: [GRANT('app-id-1'), GRANT(owner)], principal: 'inspire-app', grantee: 'app-id-1' });
    assert.equal(p.principal, 'inspire-app');
    assert.deepEqual(p.statements, [GRANT('app-id-1')]);
    assert.doesNotMatch(JSON.stringify(p), new RegExp(owner, 'i'));
  }
  assert.equal(permissionRequired({ statements: [GRANT('someone@example.com')], principal: 'someone@example.com' }).principal, 'someone@example.com');
  assert.equal(permissionRequired({ statements: [GRANT('a'), GRANT('b')] }).statements.length, 2);
});

test('REQ-226: the App read dialog built from an offer that names an owner group drops it, and the dialog names the App', () => {
  const found = { app_unreadable: { tables: [{ table: 'c.s.t' }], app: { id: 'app-id-1', name: 'admins' }, grants: [GRANT('admins'), GRANT('app-id-1')] } };
  const { permissions } = appReadPermissions(found, 'app-id-1');
  assert.equal(permissions.length, 1);
  assert.deepEqual(permissions[0].statements, [GRANT('app-id-1')]);
  assert.equal(permissions[0].principal, 'admins');
});

test('REQ-226: the Build dialog keeps the App identity grants only and names the App, never an owner group', () => {
  const left = [{ table: 'c.s.t', grants: [GRANT('data-owners'), GRANT('app-id-1')] }];
  const p = I.appIdentityReadPermission(left, 'app-id-1', 'inspire-app');
  assert.deepEqual(p.statements, [GRANT('app-id-1')]);
  assert.equal(p.principal, 'inspire-app');
  assert.equal(p.principal_name, 'inspire-app');
  assert.doesNotMatch(JSON.stringify(p), /data-owners/);
});

test('REQ-226: an owner group is read from the App permission list (held only through inheritance, never shared on the App), never by its name', () => {
  const acl = { access_control_list: [
    { group_name: 'admins', all_permissions: [{ permission_level: 'CAN_MANAGE' }] },
    { group_name: 'data-owners', all_permissions: [{ permission_level: 'CAN_MANAGE', inherited: true, inherited_from_object: ['/apps/'] }] },
    { group_name: 'finance_owners', all_permissions: [{ permission_level: 'IS_OWNER', inherited: true }] },
    { group_name: 'analysts', all_permissions: [{ permission_level: 'IS_OWNER' }] },
    { group_name: 'leads', all_permissions: [{ permission_level: 'CAN_MANAGE', inherited: true }, { permission_level: 'CAN_USE', inherited: false }] },
    { group_name: 'inspire-admins', all_permissions: [{ permission_level: 'CAN_USE' }] },
    { group_name: 'users', all_permissions: [{ permission_level: 'CAN_USE' }] },
    { user_name: 'maker@example.com', all_permissions: [{ permission_level: 'CAN_MANAGE', inherited: true }] },
    { user_name: 'viewer@example.com', all_permissions: [{ permission_level: 'CAN_USE' }] },
  ] };
  assert.deepEqual(I.appOwnerGroups(acl), ['data-owners', 'finance_owners']);
  assert.deepEqual(I.appGrantees(I.appAudience(acl), I.appOwnerGroups(acl)),
    ['analysts', 'leads', 'inspire-admins', 'account users', 'maker@example.com', 'viewer@example.com']);
});
