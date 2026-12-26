const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { serverTiming } = require('../lib/serverTiming');

test.after(() => S.stopServer());
const Q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;

test('REQ-1389: the cold-load routes answer with their own server time, so a timed walk can split server from browser', async () => {
  S.reset({ notebookPresent: true, runStates: { 801: 'RUNNING' }, sessionList: [] });
  for (const path of [`/api/inspire/sessions?${Q}`, `/api/inspire/run-figures?${Q}&session_id=42`]) {
    const got = await S.request('GET', path, { person: 'reader@example.com' });
    assert.match(String(got.headers['server-timing']), /^app;dur=\d+(\.\d+)?$/, `${path} ${got.status}`);
  }
});

test('REQ-1389: a route outside the cold-load set carries no timing header', async () => {
  const got = await S.request('GET', '/api/inspire/value/totals?' + Q, { person: 'reader@example.com' });
  assert.equal(got.headers['server-timing'], undefined);
});

test('REQ-1389: the timing is set when the answer is sent, after the handler waited', async () => {
  const headers = {};
  const res = { headersSent: false, setHeader: (k, v) => { headers[k] = v; }, writeHead() { return this; } };
  await new Promise((resolve) => serverTiming({ method: 'GET', originalUrl: '/api/inspire/sessions?x=1' }, res, resolve));
  await new Promise((r) => setTimeout(r, 30));
  res.writeHead(200);
  assert.ok(Number(/dur=([\d.]+)/.exec(headers['Server-Timing'])[1]) >= 25, headers['Server-Timing']);
});
