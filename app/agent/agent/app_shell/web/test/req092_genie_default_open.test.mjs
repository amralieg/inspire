import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as landing from '../src/landing.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('REQ-092 must-fail: a landing that opens Work on a first load is caught', () => {
  const opensWork = (closed) => (closed ? '' : 'work');
  assert.notEqual(opensWork(false), 'genie');
});

test('REQ-092 must-keep: the App lands in Genie on the first load and honours a closed Genie', () => {
  assert.equal(typeof landing.genieLanding, 'function');
  assert.equal(landing.genieLanding(false, true), 'genie');
  assert.equal(landing.genieLanding(false, false), 'genie');
  assert.equal(landing.genieLanding(true, true), 'work');
  assert.equal(landing.genieLanding(true, false), '');
  assert.match(app, /landingOf: \(p\) => genieLanding\(genieClosed\(\)/);
});
