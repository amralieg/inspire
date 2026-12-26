import test from 'node:test';
import assert from 'node:assert/strict';
import { appVersionLines } from '../src/lib/implementWizard.js';

test('D-LIVE2: a first build whose App never served still shows its App', () => {
  const history = [{ spec_version: 1, status: 'failed', asset_status: { app: { state: 'failed', spec_version: 1 } } }];
  assert.equal(appVersionLines(history).side, 'Side App: v1 (not live yet)');
  assert.equal(appVersionLines(history).live, '');
});

test('D-LIVE2: a served live App keeps its Live line and adds no fallback', () => {
  const history = [{ spec_version: 2, status: 'ready', asset_status: { app: { state: 'ready', spec_version: 2 } } }];
  const lines = appVersionLines(history);
  assert.equal(lines.live, 'Live: v2');
  assert.equal(lines.side, '');
});
