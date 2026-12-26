// REQ-1395 (C89-MISSINGTABLE-500): before Discover has created them, a missing __inspire_session / __inspire_usecases /
// __inspire_value_answers reads as empty (200) for the launcher of a fresh session, never 500.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const one = (path) => `${path}${path.includes('?') ? '&' : '?'}${W.DB}&session_id=${W.SECRET}`;
const UC = '&use_case_id=N01-U01';

for (const [label, path, field] of [['run-figures', one('/api/inspire/run-figures'), 'total'], ['value answers', one('/api/inspire/value/answers') + UC, 'answers']]) {
  test(`REQ-1395 ${label}: the launcher of a fresh session whose tables do not exist yet gets 200 with empty data`, async () => {
    await W.seed();
    W.world.missingTables = new Set(['__inspire_session', '__inspire_usecases', '__inspire_value_answers']);
    const got = await S.request('GET', path, { person: W.LAUNCHER });
    assert.equal(got.status, 200, `${label} answers ${got.status}: ${got.text.slice(0, 240)}`);
    assert.ok(field in got.data, `${label} carries ${field}: ${got.text.slice(0, 240)}`);
    assert.ok(field === 'total' ? got.data.total === 0 : Object.keys(got.data.answers).length === 0, `${label} is empty: ${got.text.slice(0, 240)}`);
  });
}
