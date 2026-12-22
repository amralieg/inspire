import test from 'node:test';
import assert from 'node:assert/strict';
import { useCasesWithDocs } from '../src/lib/artifactFiles.js';

const idOf = (uc) => uc.id;
const file = (name) => ({ name, is_directory: false });

test('REQ-1179: a use case with an infographic file is listed in the Documents panel even without a docs_generated_at stamp', () => {
  const got = useCasesWithDocs([{ id: 'N01-U01' }, { id: 'N01-U02' }], new Set(), [file('N01-U01 Orders_infograph_en.pdf')], idOf);
  assert.deepEqual(got.map(idOf), ['N01-U01']);
});

test('REQ-1179: stamped or made use cases stay listed, and one with no file of its own stays out', () => {
  const got = useCasesWithDocs([{ id: 'A', docs_generated_at: '2026-01-01' }, { id: 'B' }, { id: 'C' }], new Set(['B']), [], idOf);
  assert.deepEqual(got.map(idOf), ['A', 'B']);
});
