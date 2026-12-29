import test from 'node:test';
import assert from 'node:assert/strict';
import { appVersionLines } from '../src/lib/implementWizard.js';

const failed = (v) => ({ spec_version: v, status: 'failed', spec_json: { outputs: { app: true } }, asset_status: { app: { state: 'failed', spec_version: v } } });

test('D-LIVE2: two never-served builds show the newest as the side App, in either order, with no Live line', () => {
  for (const history of [[failed(1), failed(2)], [failed(2), failed(1)]]) {
    assert.equal(appVersionLines(history).side, 'Side App: v2 (not live yet)');
    assert.equal(appVersionLines(history).live, '');
  }
});
