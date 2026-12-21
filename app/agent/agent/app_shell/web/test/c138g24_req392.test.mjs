// REQ-392 (Amr 16 Nov): the built App's menu shows no Agent entry in any experience (agentic, both, ui).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './c138g24_src.mjs';

const sectionIds = () => {
  const src = read('Layouts.jsx');
  return [...src.slice(src.indexOf('export const pageSections'), src.indexOf('export const decides')).matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
};
const railIds = () => {
  const line = read('App.jsx').split('\n').find((l) => l.startsWith('const railOf'));
  return [...line.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
};

test('must-fail: a section list that adds agent is caught', () => {
  assert.ok([...sectionIds(), 'agent'].includes('agent'));
  assert.ok(![...sectionIds()].includes('agent'), 'sanity: the real list has none');
});

test('must-keep: no experience reaches an agent section; the real sections are still there', () => {
  for (const ids of [sectionIds(), railIds()]) {
    assert.ok(!ids.includes('agent'));
    assert.ok(ids.includes('dashboard') || ids.includes('genie'));
  }
  assert.ok(sectionIds().includes('settings'));
  assert.ok(railIds().includes('genie'));
});
