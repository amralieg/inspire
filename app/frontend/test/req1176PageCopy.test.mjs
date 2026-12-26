// REQ-1176 (REQ-017, PRESENT): the Build page copy stays trimmed. Must-keep: the real page sources pass the guard.
// Must-fail: a temp copy of the real source with one over-long paragraph and one internal term is caught by the same guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paragraphs, copyLiterals, tooLong, jargonIn, MAX_WORDS } from './mvpPageCopy.test.mjs';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const real = ['pages/ImplementPage.jsx', 'components/MvpProgress.jsx'].map((f) => fs.readFileSync(path.join(SRC, f), 'utf8'));
const problems = (sources) => [...tooLong(sources.flatMap(paragraphs)), ...jargonIn(sources.flatMap((s) => [...paragraphs(s), ...copyLiterals(s)]))];

test('REQ-1176 must-keep: the real Build page copy has no over-long paragraph and no internal term', () => {
  assert.deepEqual(problems(real), []);
});

test('REQ-1176 planted: the real source plus one over-long paragraph and one lane/run id line is caught', () => {
  const planted = [real[0] + `\n<p>${'word '.repeat(MAX_WORDS + 5)}</p>\nconst x = 'Build failed in lane 3, see run id 42';\n`, real[1]];
  assert.equal(problems(planted).length, 2);
});
