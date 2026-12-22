import test from 'node:test';
import assert from 'node:assert/strict';
import { HEADER_ACTIONS, TITLE_CLASS, headerPlace } from '../src/lib/useCaseHeader.js';

test('the version stays on the place line, never alone', () => {
  assert.equal(headerPlace({ domain: 'Sales', subdomain: 'Orders', version: 1 }), 'Sales › Orders · v1');
  assert.equal(headerPlace({ domain: 'Sales', version: 0 }), 'Sales · v0');
  assert.equal(headerPlace({ version: 2 }), 'v2');
  assert.equal(headerPlace({}), '');
});

test('the title is never cut and the action buttons never shrink into each other', () => {
  assert.doesNotMatch(TITLE_CLASS, /line-clamp|truncate|overflow-hidden/);
  assert.match(TITLE_CLASS, /break-words/);
  assert.match(HEADER_ACTIONS, /flex-wrap/);
  assert.match(HEADER_ACTIONS, /\[&>\*\]:shrink-0/);
  assert.match(HEADER_ACTIONS, /\[&>\*\]:whitespace-nowrap/);
});
