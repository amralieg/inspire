const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

test('REQ-1405: an MVP spec that names only Dashboard and Alert is built with the App and its Genie Agent, linked to the App URL', () => {
  const out = I.withInspireUrl(I.withMvpApp({ outputs: { dashboard: true, alert: true } }), 'https://x.example.databricksapps.com');
  assert.equal(out.outputs.app, true);
  assert.equal(out.outputs.genie_space, true);
  assert.equal(out.outputs.dashboard, true);
  assert.equal(out.outputs.inspire_url, 'https://x.example.databricksapps.com');
});

test('REQ-1405: must-keep: an App the spec already decides, a notebook build and a non-spec pass through unchanged', () => {
  const off = { outputs: { app: false, dashboard: true } };
  assert.equal(I.withMvpApp(off), off);
  const nb = { outputs: { notebook: true } };
  assert.equal(I.withMvpApp(nb), nb);
  assert.equal(I.withMvpApp(null), null);
  const set = { outputs: { app: true, genie_space: true } };
  assert.equal(I.withMvpApp(set), set);
});
