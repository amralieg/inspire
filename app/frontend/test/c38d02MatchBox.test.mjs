// C36-W2-04 (T-WIZ-13/14): the Monitor match box shows the verdict line and expandable per-piece rows, reusing the Review's Piece.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const box = readFileSync(new URL('../src/components/match/MatchMonitorBoxes.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/components/match/MatchResultsPanel.jsx', import.meta.url), 'utf8');

test('C36-W2-04: the box reuses the Review Piece (requirement, evidence columns, gap), no second copy', () => {
  assert.match(panel, /export function Piece\(/);
  assert.match(box, /import \{[^}]*\bPiece\b[^}]*\} from '\.\/MatchResultsPanel'/);
  assert.doesNotMatch(box, /function Piece\(/);
  assert.match(box, /<Piece\b/);
});

test('C36-W2-04: the box shows "Full match . N% sure" from VERDICT_TEXT', () => {
  assert.match(box, /VERDICT_TEXT/);
  assert.match(box, /% sure/);
});

test('C36-W2-04: the name prints once (description is skipped when it repeats the name)', () => {
  assert.match(box, /description[^\n]*includes\(u\.name\)|u\.name[^\n]*description/);
});

test('C36-W2-04 / T-WIZ-14: the box expands and collapses', () => {
  assert.match(box, /aria-expanded=/);
  assert.match(box, /useState\(/);
});

test('C36-W2-04: Piece shows no keep/drop choices without onChoose (Monitor is read-only)', () => {
  assert.match(panel, /onChoose && piece\.status !== 'matched'|piece\.status !== 'matched' && onChoose/);
});

test('REQ-579: a first answer of state none keeps polling (bounded), so boxes appear once the agent writes the inputs', () => {
  assert.match(box, /NONE_POLLS/);
  assert.match(box, /next\.state === 'none' && nones < NONE_POLLS/);
});
