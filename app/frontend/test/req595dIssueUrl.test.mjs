import test from 'node:test';
import assert from 'node:assert/strict';
import { newIssueUrl, ISSUE_URL_MAX } from '../src/lib/issues.js';

test('a long report still gives a link GitHub accepts', () => {
  const url = newIssueUrl({ title: 'Build failed', body: 'x'.repeat(40000) });
  assert.ok(url.length <= ISSUE_URL_MAX);
  assert.match(new URL(url).searchParams.get('body'), /Paste the copied report here/);
});

test('a short report goes whole into the link', () => {
  const url = newIssueUrl({ title: 'T', body: 'short body' });
  assert.equal(new URL(url).searchParams.get('body'), 'short body');
  assert.equal(newIssueUrl(null), 'https://github.com/amralieg/inspire/issues/new');
});
