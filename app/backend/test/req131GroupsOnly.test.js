// REQ-131: a principal search for groups reads the Groups directory only, never the Users directory; a search for users reads Users only;
// no type keeps the one box that searches both.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const scimCalls = () => S.state.calls.filter((c) => /scim\/v2\/(Users|Groups)$/.test(c.path)).map((c) => c.path.split('/').pop());
const search = async (type) => {
  await W.seed({});
  const before = S.state.calls.length;
  const got = await S.request('GET', `/api/inspire/implement/principals?q=an${type ? `&type=${type}` : ''}`, { person: W.COLLEAGUE });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  return S.state.calls.slice(before).filter((c) => /scim\/v2\/(Users|Groups)$/.test(c.path)).map((c) => c.path.split('/').pop());
};

test('type=group reads Groups and never Users', async () => {
  assert.deepEqual(await search('group'), ['Groups']);
});

test('type=user reads Users and never Groups', async () => {
  assert.deepEqual(await search('user'), ['Users']);
});

test('no type still searches users and groups', async () => {
  assert.deepEqual((await search('')).sort(), ['Groups', 'Users']);
});
