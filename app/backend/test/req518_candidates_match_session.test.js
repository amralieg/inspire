const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const SECRET_TEXT = /SecretCo|Secret margin plan|SecretCo results/;
const ROUTES = [['candidates', '/api/inspire/candidates'], ['match result', '/api/inspire/match/result']];

for (const [label, path] of ROUTES) {
  test(`REQ-518 ${label}: a person who did not launch the session and cannot read its scope gets 403 with request 'person'`, async () => {
    await W.seed();
    const got = await S.request('GET', `${path}?${W.DB}&session_id=${W.SECRET}`, { person: W.READER });
    assert.equal(got.status, 403, `${label} answers ${got.status} to ${W.READER}: ${got.text.slice(0, 240)}`);
    assert.equal(got.data && got.data.request, 'person', got.text.slice(0, 240));
    assert.ok(!SECRET_TEXT.test(got.text), got.text.slice(0, 240));
    assert.ok(!S.state.calls.some((c) => /__inspire_(candidates|match)/.test(c.statement || '')), `${label} read the session's tables before the check`);
  });

  test(`REQ-518 ${label}: the same person still reads a session whose scope they can read`, async () => {
    await W.seed();
    const got = await S.request('GET', `${path}?${W.DB}&session_id=${W.OPEN}`, { person: W.READER });
    assert.equal(got.status, 200, `${label} answers ${got.status}: ${got.text.slice(0, 240)}`);
  });
}
