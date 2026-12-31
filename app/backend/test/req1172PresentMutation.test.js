// REQ-1172 (REQ-044, PRESENT): the Genie-off reason shows plain words only.
// Must-keep: the real plainWhy. Must-fail: an identity stub (the pre-fix behaviour) leaks the UUID, path and traceback and is caught by the same check.
const test = require('node:test');
const assert = require('node:assert/strict');
const GC = require('../lib/genieCodeCheck');

const RAW = 'route refused 123e4567-e89b-12d3-a456-426614174000 in /opt/env/lib/python3/site.py\nTraceback (most recent call last):\n  File "x.py"';
const leaks = (fn) => { const out = fn(RAW); return /[0-9a-f]{8}-[0-9a-f]{4}-/i.test(out) || out.includes('/opt/env') || out.includes('Traceback'); };

test('REQ-1172 must-keep: the real reason has no UUID, path or traceback and keeps the words', () => {
  assert.equal(leaks(GC.plainWhy), false);
  assert.match(GC.plainWhy(RAW), /^route refused/);
});

test('REQ-1172 planted: an identity stub leaks and is caught', () => {
  assert.equal(leaks((text) => String(text)), true);
});
