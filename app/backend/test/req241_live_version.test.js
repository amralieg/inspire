// REQ-241: after a keep-previous publish (v6 live, v7 side App) the live version is v6 everywhere, so the next vibe's "replace" targets v6, never the side App v7.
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

test('REQ-241: the Build page, the control view, the vibe choices and the backend History row all name v6 live and v7 as the side App', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const I = require('../lib/inspireImplement');
  assert.equal(W.liveAppVersion(rows()), 6);
  assert.equal(W.sideAppVersion(rows()), 7);
  assert.equal(C.liveVersion(rows()), 6);
  assert.equal(I.liveBuiltRow(rows()).spec_version, 6);
  assert.equal(W.liveVersionForVibes(rows()), 6, 'the next vibe replaces v6, not v7');
  assert.deepEqual(W.appVersionLines(rows()).live, 'Live: v6');
});

test('REQ-241 (must-keep): with no kept App the newest built App is live', async () => {
  const W = await lib('implementWizard.js');
  const plain = [{ spec_version: 3, status: 'ready', asset_status: { app: { state: 'ready', spec_version: 3 } } }];
  assert.equal(W.liveAppVersion(plain), 3);
  assert.equal(W.sideAppVersion(plain), null);
});

test('D-LIVE2: with no App ever served, the Build page names the newest build and its App state stays visible', async () => {
  const W = await lib('implementWizard.js');
  const failedFirst = [{ spec_version: 1, status: 'failed', asset_status: { app: { state: 'failed', spec_version: 1 } } }];
  assert.equal(W.appVersionLines(failedFirst).live, 'Newest build: v1 (its App has not served yet)');
  assert.equal(W.appVersionLines(rows()).live, 'Live: v6');
  assert.equal(W.appVersionLines([]).live, '');
});
