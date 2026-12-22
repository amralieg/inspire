// D-LIVE row guard: the live version is the one whose App serves the live App name (the kept v6 under keep-previous), never the newest side build.
// Must-fail: stubs that read "newest built = live" are caught by the check. Must-keep: the real frontend and backend modules pass it.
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

function check(W, C, I) {
  assert.equal(W.liveAppVersion(rows()), 6);
  assert.equal(W.sideAppVersion(rows()), 7);
  assert.equal(C.liveVersion(rows()), 6);
  assert.equal(I.liveBuiltRow(rows()).spec_version, 6);
}

test('D-LIVE must-fail: modules that call the newest build live are caught', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const I = require('../lib/inspireImplement');
  assert.throws(() => check({ ...W, liveAppVersion: (r) => Math.max(...r.map((x) => x.spec_version)) }, C, I));
  assert.throws(() => check(W, { ...C, liveVersion: (r) => r[r.length - 1].spec_version }, I));
  assert.throws(() => check(W, C, { liveBuiltRow: (r) => r[r.length - 1] }));
});

test('D-LIVE must-keep: the real modules agree on v6 live and v7 side', async () => {
  check(await lib('implementWizard.js'), await lib('implementControl.js'), require('../lib/inspireImplement'));
});
