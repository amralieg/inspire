import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalHash, screenSectionOf } from '../src/links.js';

const pages = [{ id: 'loss' }];
const sectionsOf = () => ['dashboard', 'work', 'genie'];

test('REQ-393: an Agentic build opens on the dashboard, other builds on Work', () => {
  assert.equal(screenSectionOf('agentic', sectionsOf()), 'dashboard');
  assert.equal(screenSectionOf('ui', sectionsOf()), 'work');
  assert.equal(screenSectionOf('both', sectionsOf()), 'work');
  assert.equal(screenSectionOf('ui', ['dashboard']), 'dashboard');
});

test('REQ-393: a deep link to the removed Agent page on an Agentic build lands on the dashboard', () => {
  assert.equal(canonicalHash('#/loss/agent', { pages, sectionsOf, landingOf: () => 'dashboard' }), '#/loss/dashboard');
  assert.equal(canonicalHash('#/loss', { pages, sectionsOf, landingOf: () => 'dashboard' }), '#/loss/dashboard');
});
