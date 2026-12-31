const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { SAMPLES, BOSS, ME } = require('./support/routeSamples');

// W06 probe (REQ-806): case variants of the forwarded identity must not change who passes a rule.
test.after(() => S.stopServer());

const OWNER = 'owner@example.com';
const ownedBuild = [{ session_id: '1001', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', created_by: OWNER }];
const world = () => ({ managers: [BOSS], history: ownedBuild, launchers: { 77: OWNER }, sessionLaunchers: { 1001: OWNER } });
const grant = SAMPLES.find((x) => x.key === 'POST /api/inspire/implement/grant-access');
const managersRoute = SAMPLES.find((x) => x.rule === 'managers');
const refused = (got) => got.status === 403 && Boolean(got.data && got.data.policy);
const send = (s, o) => { S.reset(world()); return S.request(s.method, s.path, { body: s.body, ...o }); };

for (const [name, person] of [['upper-case', OWNER.toUpperCase()], ['mixed-case', 'Owner@' + 'Example.COM'], ['padded', `  ${OWNER}  `]]) {
  test(`owner as ${name} email is still the owner`, async () => {
    const got = await send(grant, { person });
    assert.equal(refused(got), false, `${got.status} ${got.text.slice(0, 200)}`);
  });
}
test('a different person whose email only differs by case from nobody gets no owner rights', async () => {
  const got = await send(grant, { person: ME.toUpperCase() });
  assert.ok(refused(got), got.text.slice(0, 200));
});
test('header NAME case variants reach the same identity', async () => {
  S.reset(world());
  const got = await S.request(grant.method, grant.path, { body: grant.body, signedIn: false, headers: { 'X-Forwarded-Email': OWNER.toUpperCase(), 'X-FORWARDED-ACCESS-TOKEN': 'x' } });
  assert.ok(got.status !== 500, got.text.slice(0, 200));
});
test('email header (plain) wins over preferred-username naming the owner', async () => {
  S.reset(world());
  const got = await S.request(grant.method, grant.path, { body: grant.body, signedIn: false, headers: { 'x-forwarded-email': ME, 'x-forwarded-preferred-username': OWNER, 'x-forwarded-access-token': 'x' } });
  assert.ok(refused(got), got.text.slice(0, 200));
});
test('a manager named in upper case with no user token is refused on a managers route', async () => {
  const got = await send(managersRoute, { person: BOSS.toUpperCase(), userToken: false });
  assert.ok(got.status === 401 || refused(got), `${got.status} ${got.text.slice(0, 200)}`);
  assert.deepEqual(S.state.calls.filter((c) => c.category === 'action'), []);
});
test('a manager in upper case WITH the token still passes (case-insensitive manager match)', async () => {
  const got = await send(managersRoute, { person: BOSS.toUpperCase() });
  assert.equal(refused(got), false, `${got.status} ${got.text.slice(0, 200)}`);
});
