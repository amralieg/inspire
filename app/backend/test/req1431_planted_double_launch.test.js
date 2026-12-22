// REQ-1431: the single-launch check catches a generate-genie that answers a repeat press with 409 "still queued" or starts a second job,
// and keeps passing on the real route.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const IA = require('./support/implementApp');
const LB = require('../lib/launchBoard');

const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_ids: ['N01-U01'], notebook_path: '/Shared/nb' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (url, path, method = 'POST') => new Promise((resolve, reject) => {
  const req = http.request(url + path, { method, headers: { 'Content-Type': 'application/json' } }, (res) => {
    let text = '';
    res.on('data', (c) => { text += c; });
    res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(text) }));
  });
  req.on('error', reject);
  req.end(method === 'POST' ? JSON.stringify(BODY) : undefined);
});

async function pressTwiceAndCountJobs(url, jobs) {
  const first = await send(url, '/api/inspire/generate-genie');
  assert.equal(first.status, 202);
  const again = await send(url, '/api/inspire/generate-genie');
  assert.notEqual(again.status, 409, JSON.stringify(again.data).slice(0, 200));
  assert.equal(again.data.launch_id, first.data.launch_id);
  await sleep(700);
  assert.equal(jobs.length, 1, `${jobs.length} build jobs`);
}

test('REQ-1431 planted: a route that 409s the repeat press and starts a second job is caught', async () => {
  const jobs = [];
  const app = express();
  app.post('/api/inspire/generate-genie', (req, res) => {
    if (jobs.length) { jobs.push('second'); return res.status(409).json({ error: 'spec v2 is still queued' }); }
    jobs.push('first');
    res.status(202).json({ launch_id: 'L1' });
  });
  const srv = await IA.listen(app);
  try {
    await assert.rejects(() => pressTwiceAndCountJobs(srv.url, jobs), /still queued|build jobs/);
  } finally { await srv.close(); }
});

test('REQ-1431 kept: the real route joins the repeat press and starts one job', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  const { app, jobs } = IA.makeApp({ triggerDelayMs: 1500 }, { mount: (a) => a.get('/api/run/launch/:launchId', LB.follow) });
  const srv = await IA.listen(app);
  try {
    await pressTwiceAndCountJobs(srv.url, jobs);
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
    await srv.close();
  }
});
