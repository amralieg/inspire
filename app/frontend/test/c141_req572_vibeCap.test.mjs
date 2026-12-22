import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clampVibe, VIBE_MAX_CHARS } from '../src/lib/docgen/docOptions.js';

test('REQ-572: the vibe text handed to every document and LLM call is capped, not only the box', () => {
  assert.equal(clampVibe('  Board tone  '), 'Board tone');
  assert.equal(clampVibe('x'.repeat(VIBE_MAX_CHARS + 500)).length, VIBE_MAX_CHARS);
  assert.equal(clampVibe(undefined), '');
  const src = readFileSync(new URL('../src/lib/generateDocs.js', import.meta.url), 'utf8');
  assert.match(src, /vibe: clampVibe\(options\.vibe\)/);
  const ui = readFileSync(new URL('../src/components/GenerateDocsPages.jsx', import.meta.url), 'utf8');
  assert.match(ui, /maxLength=\{VIBE_MAX_CHARS\}/);
});
