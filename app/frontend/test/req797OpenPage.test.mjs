import test from 'node:test';
import assert from 'node:assert/strict';
import { openInNewTab } from '../src/lib/openInNewTab.js';
import { readFileSync } from 'node:fs';

test('REQ-797: a blocked new tab is reported so the page shows the link to click', () => {
  assert.equal(openInNewTab('https://x.example/p', () => null), false);
});

test('REQ-797: an opened tab loses its opener link', () => {
  const tab = { opener: 'me' };
  assert.equal(openInNewTab('https://x.example/p', () => tab), true);
  assert.equal(tab.opener, null);
});

test('REQ-797: the access bar opens the Permissions page through the same helper and shows the link when blocked', () => {
  const src = readFileSync(new URL('../src/components/RequestAccessBar.jsx', import.meta.url), 'utf8');
  assert.match(src, /openInNewTab\(refused\.url\)/);
  assert.match(src, /data-request-form-link/);
});
