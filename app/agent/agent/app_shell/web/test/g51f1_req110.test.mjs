import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './c138g24_src.mjs';

const layouts = read('Layouts.jsx');
const sections = layouts.slice(layouts.indexOf('export const pageSections'), layouts.indexOf('export const decides'));

test('REQ-110: the left nav sections carry no feedback or reports entry', () => {
  assert.ok(sections.length > 40, 'pageSections found');
  assert.doesNotMatch(sections, /'feedback'|'reports'/);
});

test('REQ-110: Settings holds Report an issue and Reported issues', () => {
  const fb = read('Feedback.jsx');
  assert.match(fb, /Report an issue/);
  assert.match(fb, /Reported issues/);
  assert.match(read('Page.jsx'), /FeedbackSettings/);
});
