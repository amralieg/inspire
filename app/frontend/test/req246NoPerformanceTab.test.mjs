import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_TABS } from '../src/lib/tabs.js';
import { SHOWCASE_PAGES } from '../src/lib/showcase.js';

test('REQ-246: the top nav has no Performance tab', () => {
  assert.ok(APP_TABS.length > 0);
  for (const tab of APP_TABS) {
    assert.doesNotMatch(`${tab.id} ${tab.label}`, /performance/i);
  }
});

test('REQ-246: no showcase page is named Performance', () => {
  assert.ok(SHOWCASE_PAGES.every((id) => !/performance/i.test(id)));
});
