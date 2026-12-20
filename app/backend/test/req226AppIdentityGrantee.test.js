// REQ-226: the Permission Required entry for the App's own reads grants to the App's service principal only, never to a group.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const SP = '3f2a1b00-1111-4222-8333-444455556666';
const grant = (who) => `GRANT SELECT ON TABLE \`main\`.\`s\`.\`t\` TO \`${who}\``;
const left = (...who) => [{ table: 'main.s.t', owner: 'your data owner', grants: who.map(grant) }];

test('a planted group grantee is never in the App identity entry (must-fail on the old code)', () => {
  const got = I.appIdentityReadPermission(left('admins', SP), SP, 'riverside-assets');
  assert.deepEqual(got.statements, [grant(SP)]);
  assert.ok(!got.statements.some((s) => /admins/.test(s)));
});

test('only a group grantee: no entry at all', () => {
  assert.equal(I.appIdentityReadPermission(left('admins'), SP, 'riverside-assets'), null);
});

test('the App service principal case keeps its grant and the copy names the App identity and who can grant (must-keep)', () => {
  const got = I.appIdentityReadPermission(left(SP), SP, 'riverside-assets');
  assert.deepEqual(got.statements, [grant(SP)]);
  assert.match(got.why, /App riverside-assets/);
  assert.match(got.why, /App identity, not a group/);
  assert.match(got.why, /data owner or a workspace admin runs the grant/);
});
