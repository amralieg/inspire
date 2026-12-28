const test = require('node:test');
const assert = require('node:assert/strict');
const { createJobWithRunAsFallback } = require('../lib/jobCreate');

const fakeFetch = (statuses) => {
  const sent = [];
  const fn = async (body) => {
    sent.push({ body: JSON.parse(JSON.stringify(body)) });
    return { status: statuses[sent.length - 1], ok: statuses[sent.length - 1] < 400 };
  };
  return { fn, sent };
};

test('a 403 on a job created with run_as is retried once as the App, without run_as', async () => {
  const { fn, sent } = fakeFetch([403, 200]);
  const resp = await createJobWithRunAsFallback(fn, { name: 'j', run_as: { service_principal_name: 'b' } });
  assert.equal(resp.ok, true);
  assert.equal(sent.length, 2);
  assert.ok(sent[0].body.run_as);
  assert.equal('run_as' in sent[1].body, false);
});

test('a 403 without run_as, or a non-403 refusal, is returned as is with no retry', async () => {
  for (const [status, payload] of [[403, { name: 'j' }], [400, { name: 'j', run_as: { service_principal_name: 'b' } }]]) {
    const { fn, sent } = fakeFetch([status]);
    const resp = await createJobWithRunAsFallback(fn, payload);
    assert.equal(resp.status, status);
    assert.equal(sent.length, 1);
  }
});

test('a build job create goes through the run_as fallback in server.js', () => {
  const src = require('node:fs').readFileSync(require.resolve('../server.js'), 'utf8');
  assert.match(src, /createJobWithRunAsFallback\(sendJobCreate, createPayload\)/);
  assert.match(src, /const sendJobCreate = \(body\) => dbFetch\(host, token, '\/api\/2\.1\/jobs\/create'/);
  assert.equal((src.match(/'\/api\/2\.1\/jobs\/create'/g) || []).length, 1, 'server.js has one job create sender, the one it hands the retry policy');
});
