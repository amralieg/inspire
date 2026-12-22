import test from 'node:test';
import assert from 'node:assert/strict';
import { STRATEGY_DOCS_TITLE } from '../src/lib/docsTitle.js';

test('REQ-1544: the docs dialog and its progress panel are titled Strategy Docs, not Generate Docs', () => {
  assert.equal(STRATEGY_DOCS_TITLE, 'Strategy Docs');
  assert.doesNotMatch(STRATEGY_DOCS_TITLE, /generate/i);
});
