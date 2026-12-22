import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, staleShell } from '../walk1151.mjs';
const page = (f) => `<script src="/assets/${f}"></script><p>home</p>`;
dryRunSuite(test, assert, spec, page('index-NEW1.js'), [['the App serves an older shell', page('index-OLD0.js')], ['no index asset is served', '<p>home</p>']], { build: 'index-NEW1.js' });
test('REQ-1151: staleShell names the served and wanted assets', () => {
  assert.equal(staleShell(['index-NEW1.js'], 'index-NEW1.js'), null);
  assert.match(staleShell(['index-OLD0.js'], 'index-NEW1.js'), /index-OLD0\.js is older than dev \(index-NEW1\.js\)/);
});
