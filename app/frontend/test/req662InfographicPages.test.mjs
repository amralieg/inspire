import test from 'node:test';
import assert from 'node:assert/strict';
import { docPages, defaultDocOptions } from '../src/lib/docgen/docOptions.js';

test('REQ-662: infographic-only pick has no content-blocks page and no repeated page, so each Next moves to a new step', () => {
  const o = { ...defaultDocOptions('English', 2), layout: 'each' };
  const pages = docPages({ ...o, kinds: ['infographic'] });
  assert.ok(!pages.includes('include'), pages.join(' > '));
  assert.ok(!pages.includes('columns'), pages.join(' > '));
  assert.equal(new Set(pages).size, pages.length, pages.join(' > '));
  assert.ok(docPages({ ...o, kinds: ['infographic', 'xlsx'] }).every((p) => p !== 'include'));
  assert.ok(docPages({ ...o, kinds: ['infographic', 'pdf'] }).includes('include'));
});
