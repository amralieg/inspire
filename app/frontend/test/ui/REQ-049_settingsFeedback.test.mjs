import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REPORT_ISSUE_URL } from '../../src/lib/brand.js';

const src = readFileSync(new URL('../../src/pages/ConfigPage.jsx', import.meta.url), 'utf8');

test('REQ-049: Settings holds Feedback and a Report an issue link', () => {
  assert.match(REPORT_ISSUE_URL, /^https:\/\/.+\/issues\/new$/);
  assert.match(src, /data-settings-feedback/);
  assert.match(src, />Feedback</);
  assert.match(src, /href=\{REPORT_ISSUE_URL\}[^>]*>Report an issue</);
});
