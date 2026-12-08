// REQ-803 R2: the run check's model probe reuses a fresh confirmed answer (0 serving calls) and reports a 429 at once (no 2/4/8 s backoff).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const params = { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7101' };
const check = () => S.request('POST', '/api/run/check', { body: { params } });
const invocations = () => S.state.calls.filter((c) => /\/invocations$/.test(c.path)).length;
const record = async () => (await S.request('GET', '/api/defaults')).data.modelAccess;

test('a 429 from the model is reported at once as rate limit: the check never sleeps 2 s or more', async () => {
  S.reset({ notebookPresent: true });
  S.state.respond = (u, method) => (method === 'POST' && /\/invocations$/.test(u.pathname) ? { status: 429, data: { error_code: 'REQUEST_LIMIT_EXCEEDED', message: 'rate limit exceeded' } } : null);
  await S.request('GET', '/api/defaults'); // start the app before the clock
  const t0 = Date.now();
  assert.equal((await check()).status, 200);
  assert.ok(Date.now() - t0 < 1500, `the check took ${Date.now() - t0} ms`);
  assert.equal((await record()).setup, 'rate limit');
});

test('two run checks 1 s apart: the second makes 0 /invocations calls', async () => {
  S.reset({ notebookPresent: true });
  assert.equal((await check()).status, 200);
  assert.ok(invocations() >= 1, 'the first check probes the model');
  await new Promise((r) => setTimeout(r, 1000));
  const before = invocations();
  assert.equal((await check()).status, 200);
  assert.equal(invocations() - before, 0, 'the second check reuses the fresh answer');
});
