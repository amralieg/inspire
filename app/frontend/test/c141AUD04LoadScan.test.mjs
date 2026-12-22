import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { scanPermissionsAtLoad } from '../src/lib/loadPermissionScan.js';

const GRANT = [{ statements: ['GRANT USE CATALOG ON CATALOG c TO `app`'] }];

test('REQ-AUD-04: the load scan raises the missing grants before any flow starts', async () => {
  const calls = [];
  const raised = [];
  const api = async (url, opts) => { calls.push([url, opts.method, opts.raise]); return { permissions: GRANT }; };
  const out = await scanPermissionsAtLoad(api, { raise: (p) => raised.push(p) });
  assert.deepEqual(calls, [['/api/run/check', 'POST', false]]);
  assert.deepEqual(raised, [GRANT]);
  assert.deepEqual(out, GRANT);
});

test('REQ-AUD-04: a clean or still-pending scan raises nothing', async () => {
  const raised = [];
  const raise = (p) => raised.push(p);
  await scanPermissionsAtLoad(async () => ({ permissions: [] }), { raise });
  await scanPermissionsAtLoad(async () => ({ permissions: GRANT, check_pending: true }), { raise });
  assert.deepEqual(raised, []);
});

test('REQ-AUD-04: the App runs the scan once the workspace is known', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /scanPermissionsAtLoad\(/);
});
