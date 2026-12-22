const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

test('REQ-1405: an MVP spec that names only Dashboard and Alert is built with the App and its Genie Agent', () => {
  const out = I.withMvpApp({ outputs: { dashboard: true, alert: true } });
  assert.equal(out.outputs.app, true);
  assert.equal(out.outputs.genie_space, true);
  assert.equal(out.outputs.dashboard, true);
});

test('REQ-1405: a choice already made, and the notebook-only build, are left as sent', () => {
  const off = { outputs: { app: false, dashboard: true } };
  assert.equal(I.withMvpApp(off), off);
  const nb = { outputs: { notebook: true } };
  assert.equal(I.withMvpApp(nb), nb);
  assert.equal(I.withMvpApp({}).outputs, undefined);
});
