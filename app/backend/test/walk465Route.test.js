'use strict';
// REQ-465 / T-465-route: the Excel-ID walk must open a finished run, not the read-only demo. The demo Review refuses Generate (GenerateDocsDialog onReadOnly -> refuseInDemo),
// so a walk on /#/demo/... waits 180 s for a Download button that never appears (runs 762669124140365 and 424961532513908). Must-fail on the base: route() ignored its args and returned the demo.
const test = require('node:test');
const assert = require('node:assert/strict');

test('T-465-route: walk465 needs --session and routes to that run\'s Review, never the demo', async () => {
  const { spec } = await import('../../scripts/live_walk/walk465.mjs');
  assert.ok((spec.needs || []).includes('session'), 'walk465 must require --session');
  assert.equal(spec.route({ session: '123' }), '/#/review/123');
  assert.doesNotMatch(String(spec.route({ session: '123' })), /demo/);
});
