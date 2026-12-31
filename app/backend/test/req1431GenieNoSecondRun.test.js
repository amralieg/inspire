// REQ-1431: generate-genie answers within the proxy bound (202 starting), a repeat press joins the one launch (no 409 "still queued"),
// and after the launch settles nothing re-submits a second build job (the walk saw a loop ~55-60 s after each submit).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const IA = require('./support/implementApp');
const LB = require('../lib/launchBoard');

const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_ids: ['N01-U01'], notebook_path: '/Shared/nb' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('REQ-1431: generate-genie starts one job; the repeat press joins it, the poll ends 200, and no later call starts another', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  const { app, jobs } = IA.makeApp({ triggerDelayMs: 1500 }, { mount: (a) => a.get('/api/run/launch/:launchId', LB.follow) });
  const srv = await IA.listen(app);
  const send = (path, method = 'POST') => new Promise((resolve, reject) => {
    const req = http.request(srv.url + path, { method, headers: { 'Content-Type': 'application/json' } }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(text) }));
    });
    req.on('error', reject);
    req.end(method === 'POST' ? JSON.stringify(BODY) : undefined);
  });
  try {
    const first = await send('/api/inspire/generate-genie');
    assert.equal(first.status, 202, JSON.stringify(first.data).slice(0, 300));
    const again = await send('/api/inspire/generate-genie');
    assert.notEqual(again.status, 409, JSON.stringify(again.data).slice(0, 300));
    assert.equal(again.data.launch_id, first.data.launch_id);
    let done = null;
    for (let i = 0; i < 60 && !done; i += 1) {
      const got = await send(`/api/run/launch/${first.data.launch_id}`, 'GET');
      if (got.status !== 202) done = got; else await sleep(100);
    }
    assert.ok(done && done.status === 200, JSON.stringify(done && done.data).slice(0, 300));
    await sleep(1500);
    assert.equal(jobs.length, 1, `${jobs.length} build jobs after the launch settled`);
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
    await srv.close();
  }
});

test('REQ-1431: a press while the notebook version is still queued joins that run: no 409, no second job', async () => {
  const { app, jobs } = IA.makeApp({ history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 3, status: 'queued', implement_run_id: '777' }] });
  const srv = await IA.listen(app);
  try {
    const got = await new Promise((resolve, reject) => {
      const req = http.request(srv.url + '/api/inspire/generate-genie', { method: 'POST', headers: { 'Content-Type': 'application/json' } }, (res) => {
        let text = '';
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(text) }));
      });
      req.on('error', reject);
      req.end(JSON.stringify(BODY));
    });
    assert.equal(got.status, 200, JSON.stringify(got.data).slice(0, 300));
    assert.equal(String(got.data.run_id), '777');
    assert.equal(jobs.length, 0);
  } finally {
    await srv.close();
  }
});
