import test from 'node:test';
import assert from 'node:assert/strict';
import { pdfPagesShown } from '../src/lib/pdfPages.js';

test('REQ-620: the catalog view shows more pages on request until the whole PDF is on screen', () => {
  assert.equal(pdfPagesShown(120, 0), 8);
  assert.equal(pdfPagesShown(120, 1), 16);
  assert.equal(pdfPagesShown(120, 99), 120);
  assert.equal(pdfPagesShown(5, 0), 5);
});
