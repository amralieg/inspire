import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { undoWordOf } from '../src/records.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (name) => readFileSync(join(SRC, name), 'utf8');

test('D-UNDO: the undo label is the kind word, Reopen for a status-only change, one shared source', () => {
  assert.equal(undoWordOf({ undo: 'Unmerge' }), 'Unmerge');
  assert.equal(undoWordOf({}, true), 'Reopen');
  assert.equal(undoWordOf({}), 'Undo');
});

test('D-UNDO: no undo confirm button is the literal "Undo it"', () => {
  for (const file of ['KindParts.jsx', 'Records.jsx']) assert.doesNotMatch(read(file), />\s*Undo it\s*</, file);
});

test('D-UNDO: each undo confirm button repeats the verb of its trigger', () => {
  const kinds = read('KindParts.jsx');
  assert.match(kinds, /<Icon name="undo" size=\{13\} \/>\{undo\}<\/button>/);
  assert.match(kinds, /\}\}>\{undo\}<\/SaveButton>/);
  assert.match(kinds, /\{group\.undo\}<\/button>/);
  assert.match(kinds, /\}\}>\{group\.undo\}<\/SaveButton>/);
  const records = read('Records.jsx');
  assert.equal(records.match(/\{undoWordOf\(undoMeta, isClosed\(current\)\)\}/g).length, 2);
});

test('D-UNDO must-fail: a confirm that drops the shared word is caught by the same patterns', () => {
  const planted = read('KindParts.jsx').replace('}}>{undo}</SaveButton>', '}}>Undo it</SaveButton>');
  assert.doesNotMatch(planted, /\}\}>\{undo\}<\/SaveButton>/);
});
