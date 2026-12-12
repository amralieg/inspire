// REQ-257 (D9, D-UPDATED): "Data refreshed" and "App published" are two times in two plain phrases, never one "Updated" time.
// Pure unit pin of the banner text; the browser walk of the same line lives in ops.test.mjs and workReopen.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bannerText } from '../src/freshness.js';

const NOW = Date.parse('2026-10-27T12:00:00Z');
const FRESH = { last_success: { ended: '2026-10-26T09:00:00Z' } };

test('REQ-257: the refresh time and the App publish time show side by side, each under its own phrase', () => {
  const text = bannerText(FRESH, NOW, false, '2026-10-26T10:00:00Z');
  assert.match(text, /^Data refreshed Oct 26, 09:00 AM UTC · App published Oct 26, 10:00 AM UTC$/);
  assert.doesNotMatch(text, /Updated/);
});

test('REQ-257: with no publish time the line carries no App published phrase, and an App never refreshed says so', () => {
  assert.doesNotMatch(bannerText(FRESH, NOW, false, ''), /App published/);
  assert.match(bannerText({ last_success: null }, NOW, false, '2026-10-26T10:00:00Z'), /^Data not refreshed yet · App published /);
});
