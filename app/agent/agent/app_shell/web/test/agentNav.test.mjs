import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { canonicalHash } from '../src/links.js';
import { SECTION_TITLES } from '../src/modes.js';

const pages = [{ id: 'loss', title: 'Loss' }];
const sectionsOf = (sections) => () => sections;

test('the Agent section has a title', () => {
  assert.equal(SECTION_TITLES.agent, 'Agent');
});

test('an agentic App with an Agent section lands on it when the link names no section', () => {
  const next = canonicalHash('#/loss', { pages, sectionsOf: sectionsOf(['agent', 'dashboard', 'work']), landingOf: () => 'agent' });
  assert.equal(next, '#/loss/agent');
});

test('a link that names a section keeps it, so the side menu still reaches the classic pages', () => {
  const next = canonicalHash('#/loss/dashboard', { pages, sectionsOf: sectionsOf(['agent', 'dashboard']), landingOf: () => 'agent' });
  assert.equal(next, null, 'already canonical: nothing to rewrite');
});

test('a classic App, or one without the Agent section, lands on the dashboard as before', () => {
  const classic = canonicalHash('#/loss', { pages, sectionsOf: sectionsOf(['dashboard', 'work']) });
  assert.equal(classic, '#/loss/dashboard');
  const noAgent = canonicalHash('#/loss', { pages, sectionsOf: sectionsOf(['dashboard']), landingOf: () => 'agent' });
  assert.equal(noAgent, '#/loss/dashboard', 'a landing the App does not show falls back to the dashboard');
});

test('D-NOAGENT: a deep link to the Agent section falls back to the dashboard when the App shows no Agent section', () => {
  const next = canonicalHash('#/loss/agent', { pages, sectionsOf: sectionsOf(['dashboard', 'work']), landingOf: () => '' });
  assert.equal(next, '#/loss/dashboard', 'the hidden section is not a valid landing, so the dashboard opens');
});

// REQ-392: the sections an App page offers (the top bar and the avatar menu read them) never include Agent, whatever the experience.
test('REQ-392: pageSections and the avatar menu name no Agent section', () => {
  const layouts = readFileSync(new URL('../src/Layouts.jsx', import.meta.url), 'utf8');
  const sections = layouts.slice(layouts.indexOf('export const pageSections'), layouts.indexOf('export const decides'));
  assert.ok(sections.includes("'dashboard'") && sections.includes("'settings'"), 'the slice is the section list');
  assert.ok(!/agent/i.test(sections), `pageSections names Agent: ${sections}`);
  assert.ok(!/['"`>]\s*Agent\s*['"`<]/.test(readFileSync(new URL('../src/AvatarMenu.jsx', import.meta.url), 'utf8')), 'the avatar menu has no Agent entry');
});
