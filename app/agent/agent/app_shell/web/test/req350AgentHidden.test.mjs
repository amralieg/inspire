import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shownSections, AGENT_PAGE_SHOWN } from '../src/modes.js';
import { canonicalHash } from '../src/links.js';

test('REQ-350: the Agent section never reaches the navigation', () => {
  assert.equal(AGENT_PAGE_SHOWN, false);
  assert.deepEqual(shownSections(['agent', 'dashboard', 'work', 'genie']), ['dashboard', 'work', 'genie']);
});

test('REQ-350: a deep link to Agent lands on the dashboard when the rail hides it', () => {
  const rail = shownSections(['agent', 'dashboard']);
  assert.equal(canonicalHash('#/loss/agent', { pages: [{ id: 'loss' }], sectionsOf: () => rail, landingOf: () => '' }), '#/loss/dashboard');
});
