import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navSections } from '../src/links.js';

test('REQ-110: Feedback and Reported issues never reach the navigation sections', () => {
  const got = navSections(['dashboard', 'work', 'feedback', 'Report an issue', 'reported-issues', 'reported_issues', 'settings', 'genie']);
  assert.deepEqual(got, ['dashboard', 'work', 'settings', 'genie']);
});

test('REQ-110: the regular sections are kept in order', () => {
  assert.deepEqual(navSections(['dashboard', 'plan', 'runs', 'alerts', 'impact', 'settings', 'performance']), ['dashboard', 'plan', 'runs', 'alerts', 'impact', 'settings', 'performance']);
});
