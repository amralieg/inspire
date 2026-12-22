// REQ-1208: a #/run page opened on a remembered run id. The person who launched the run reads it (200, state and output); a person the run
// was not launched by, or a run id the launch record has never seen (remembered from another install), is refused 403 with a plain reason
// and never a 5xx, so the page shows "Cannot read this run" instead of a broken view. Same guard for the run and its output.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const ROUTES = (id) => [`/api/run/${id}`, `/api/run/${id}/output`];

for (const path of ROUTES(777)) {
  test(`REQ-1208 must-keep: the launcher reopening remembered run 777 reads ${path} (200)`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: W.LAUNCHER });
    assert.equal(got.status, 200, got.text.slice(0, 300));
  });
  test(`REQ-1208 must-keep: the launcher is the same person whatever the case of the sign-in header (${path})`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: 'Launcher@Example.com' });
    assert.equal(got.status, 200, got.text.slice(0, 300));
  });
  test(`REQ-1208 must-fail: a person with no grant on run 777 is refused 403 on ${path}, with a reason`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: W.READER });
    assert.equal(got.status, 403, got.text.slice(0, 300));
    assert.ok(String(JSON.parse(got.text).error || '').length > 10, 'the refusal names its reason');
  });
}

test('REQ-1208 must-fail: a remembered run id the launch record has never seen is a 403 for a non-manager, never a 5xx', async () => {
  await W.seed();
  for (const path of ROUTES(999123)) {
    const got = await S.request('GET', path, { person: W.READER });
    assert.equal(got.status, 403, `${path}: ${got.text.slice(0, 300)}`);
  }
});
