import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('REQ-444: domain and subdomain names in the Domains tree set their own direction', () => {
  const src = read('../src/pages/ResultsPage.jsx');
  assert.match(src, /<span dir="auto" className=\{`[^`]*`\}>\s*\{d\}\s*<\/span>/);
  assert.match(src, /<span dir="auto" className=\{`[^`]*`\}>\{sd\}<\/span>/);
});

test('REQ-450: the value preview is throttled by the time since the last request, not restarted on every change', () => {
  const src = read('../src/components/valueWizard/usePreview.js');
  assert.match(src, /const wait = Math\.max\(0, PREVIEW_DEBOUNCE_MS - \(Date\.now\(\) - lastSent\.current\)\)/);
  assert.match(src, /lastSent\.current = Date\.now\(\)/);
  assert.match(src, /\}, wait\);/);
});
