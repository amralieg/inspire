import test from 'node:test';
import assert from 'node:assert/strict';
import { vibeCards } from '../src/lib/implementControl.js';

test('D-LIVE2: the vibe cards treat a newest App that never served as the side App, not a saved older version', () => {
  const outputs = { app: true };
  const history = [
    { spec_version: 2, status: 'ready', asset_status: { app: { state: 'failed', spec_version: 2, snapshot: true } }, spec_json: { outputs } },
    { spec_version: 1, status: 'ready', asset_status: { app: { state: 'ready', spec_version: 1, snapshot: true } }, spec_json: { outputs } },
  ];
  const app = vibeCards(history, history[0]).find((c) => c.output === 'app');
  assert.ok(app, 'an app card exists');
  assert.equal(app.side?.version, 2);
  assert.deepEqual(app.versions.map((v) => v.version), [1]);
});
