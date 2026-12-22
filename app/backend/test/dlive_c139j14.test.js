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

const readsOneRule = (live) => live.wizard(rows()) === 6 && live.control(rows()) === 6 && live.backend(rows()) === 6;

test('D-LIVE must-keep: the real backend and frontend read one live version, v6 under keep-previous', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const I = require('../lib/inspireImplement');
  assert.equal(readsOneRule({ wizard: W.liveAppVersion, control: C.liveVersion, backend: (r) => I.liveBuiltRow(r).spec_version }), true);
});

test('D-LIVE must-fail: readers that take the newest side build as live are caught', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const newest = (r) => Math.max(...r.map((x) => x.spec_version));
  assert.equal(readsOneRule({ wizard: W.liveAppVersion, control: C.liveVersion, backend: (r) => newest(r) }), false);
});
