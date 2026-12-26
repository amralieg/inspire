// REQ-241 (PRESENT): the live version is the kept v6, never the newest side build v7.
// Must-keep: the real modules. Must-fail: stub modules with the pre-fix rule (newest build is live) fail the same check.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const lib = (name) => import(pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', name)).href);
const rows = () => [
  { spec_version: 6, status: 'ready', asset_status: { app: { state: 'ready', spec_version: 6 } } },
  { spec_version: 7, status: 'ready_with_warnings', asset_status: {
    app: { state: 'ready_with_warnings', spec_version: 7 },
    kept: { state: 'kept', assets: [{ output: 'app', id: 'app-v6', url: '', title: '', version: 6, kept_in: 7 }] } } },
];
const liveVersions = (W, C, I) => [W.liveAppVersion(rows()), W.liveVersionForVibes(rows()), C.liveVersion(rows()), I.liveBuiltRow(rows()).spec_version];
const newest = (r) => Math.max(...r.map((x) => x.spec_version));

test('REQ-241 must-keep: real code names v6 live in the Build page, vibes, control view and backend', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const I = require('../lib/inspireImplement');
  assert.deepEqual(liveVersions(W, C, I), [6, 6, 6, 6]);
});

test('REQ-241 planted: stubs that treat the newest build as live are caught', () => {
  const W = { liveAppVersion: newest, liveVersionForVibes: newest };
  const C = { liveVersion: newest };
  const I = { liveBuiltRow: (r) => r.find((x) => x.spec_version === newest(r)) };
  assert.notDeepEqual(liveVersions(W, C, I), [6, 6, 6, 6]);
  assert.deepEqual(liveVersions(W, C, I), [7, 7, 7, 7]);
});
