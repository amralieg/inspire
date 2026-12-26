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

test('REQ-110: the shared shownSections helper drops Feedback entries and the hidden Agent page in one pass', async () => {
  const { shownSections } = await import('../src/modes.js');
  assert.deepEqual(shownSections(['dashboard', 'feedback', 'agent', 'work', 'genie']), ['dashboard', 'work', 'genie']);
});
