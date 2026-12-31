// REQ-110: Feedback, Report an issue and Reported issues belong in Settings, not in the left nav or the avatar menu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, words } from './c138g24_src.mjs';

const ISSUE = /feedback|report(ed)? an? issue|reported issues/i;
const navHas = (avatarSrc, sections) => words(avatarSrc).some((w) => ISSUE.test(w)) || sections.some((s) => ISSUE.test(s));

test('must-fail: a menu that lists Feedback is caught', () => {
  assert.ok(navHas(`${read('AvatarMenu.jsx')}<button>Feedback</button>`, []));
  assert.ok(navHas(read('AvatarMenu.jsx'), ['dashboard', 'Reported issues']));
});

test('must-keep: the avatar menu and the page sections list neither, Settings holds all three', () => {
  const layouts = read('Layouts.jsx');
  const sections = layouts.slice(layouts.indexOf('export const pageSections'), layouts.indexOf('export const decides'));
  assert.ok(!navHas(read('AvatarMenu.jsx'), [sections]), 'no Feedback or Reported issues entry outside Settings');
  const feedback = read('Feedback.jsx');
  assert.match(feedback, /Report an issue/);
  assert.match(feedback, /Reported issues/);
  assert.match(read('Page.jsx'), /FeedbackSettings/, 'the settings page renders the feedback group');
});
