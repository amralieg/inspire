import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordAsset } from '../assetLedger.mjs';

test('REQ-1534 recordAsset appends kind:id lines that walk_job.py tears down', () => {
  const ledger = join(mkdtempSync(join(tmpdir(), 'al-')), 'l.txt');
  recordAsset('job', '42', ledger); recordAsset('genie', 'sp1', ledger);
  assert.equal(readFileSync(ledger, 'utf8'), 'job:42\ngenie:sp1\n');
});
test('REQ-1534 recordAsset refuses unknown kinds and empty ids', () => {
  assert.throws(() => recordAsset('cluster', '1', '/dev/null'), /unknown kind/);
  assert.throws(() => recordAsset('job', '', '/dev/null'), /empty id/);
});

import { assetsFromStatus, recordFromStatus, recordFromLaunch, recordSessionStatus } from '../assetLedger.mjs';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('..', import.meta.url));
const tmpLedger = () => join(mkdtempSync(join(tmpdir(), 'al-')), 'l.txt');

test('REQ-1534 a status answer names the job, dashboard, Genie space, alert and App the build created', () => {
  const l = tmpLedger();
  const got = recordFromStatus({ latest: { app_name: 'a1' }, history: [{ job_id: 7, dashboard_id: 'd1', genie_space_id: 'g1', alert_id: 'al1', app_name: 'a1' }, { job_id: 7 }] }, l);
  assert.equal(got.length, 5);
  assert.deepEqual(readFileSync(l, 'utf8').trim().split('\n').sort(), ['alert:al1', 'app:a1', 'dashboard:d1', 'genie:g1', 'job:7']);
  assert.deepEqual(assetsFromStatus({}), []);
  assert.deepEqual(assetsFromStatus({ history: [{ job_id: '', dashboard_id: null }] }), []);
});
test('REQ-1534 a launch answer with a job_id is recorded, one without is not', () => {
  const l = tmpLedger();
  assert.equal(recordFromLaunch({ job_id: 12 }, l), true);
  assert.equal(recordFromLaunch({ launch_id: 'x' }, l), false);
  assert.equal(readFileSync(l, 'utf8'), 'job:12\n');
});
test('REQ-1534 recordSessionStatus reads the session status in the page and records its assets', async () => {
  const l = tmpLedger();
  const page = { evaluate: async (fn, arg) => { assert.equal(arg.session, '5'); return { history: [{ dashboard_id: 'dx' }] }; } };
  await recordSessionStatus(page, { session: '5' }, l);
  assert.equal(readFileSync(l, 'utf8'), 'dashboard:dx\n');
});
// A walk that POSTs a route which creates an App, job, dashboard, Genie space or alert must record what it created (assetLedger.mjs), or teardown has nothing to delete.
const CREATES = /implement\/submit|['"`]\/api\/run['"`]|runplans\/launch|generate-genie|plan\/start|match\/start|apps\/create|jobs\/create/;
const EXEMPT = new Set(['assetLedger.mjs', 'lifecyclePlan.mjs', 'rowwalk.mjs']); // helpers and pure plans: the callers record
test('REQ-1534 every live_walk script that creates an asset records it (a create path that skips recording fails here)', () => {
  const skipped = [];
  for (const f of readdirSync(here).filter((x) => x.endsWith('.mjs') && !EXEMPT.has(x))) {
    const src = readFileSync(join(here, f), 'utf8');
    if (!CREATES.test(src)) continue;
    if (/rowwalk\.mjs/.test(src) && !/POST|method: 'POST'|submit/.test(src)) continue;
    if (!/assetLedger\.mjs/.test(src)) skipped.push(f);
  }
  assert.deepEqual(skipped, [], `these walks create assets without recording them: ${skipped.join(', ')}`);
});
test('REQ-1534 rowwalk tracks every page it opens', () => {
  assert.match(readFileSync(join(here, 'rowwalk.mjs'), 'utf8'), /trackPage\(page\)/);
});
