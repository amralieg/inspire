// REQ-651: the value box Edit control is a visible labelled button (icon + 'Edit') with contrast >= 4.5:1 (primary text on the surface colour). Row-named proof with a planted must-fail source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
const box = read('ValueBox.jsx');
const style = read('UseCaseNameEditor.jsx');
const editLine = (s) => s.split('\n').find((l) => l.includes('data-value-edit=""')) || '';
const faint = /text-text-(secondary|disabled|muted)/;
const problems = (boxSrc, styleSrc) => {
  const btnStyle = (styleSrc.match(/export const EDIT_BTN = '([^']*)'/) || [])[1] || '';
  return [
    !/aria-label="Edit value"/.test(editLine(boxSrc)) && 'no label',
    !/<Pencil[^>]*\/>\s*Edit\s*<\/button>/.test(boxSrc) && 'no icon and word',
    (faint.test(editLine(boxSrc)) || faint.test(btnStyle)) && 'faint text colour',
    !(/bg-surface/.test(btnStyle) && /!text-text-primary/.test(btnStyle)) && 'not primary text on the surface',
  ].filter(Boolean);
};

test('REQ-651 must-keep: the real Edit control is labelled, has an icon and the word, and is primary text on the surface', () => assert.deepEqual(problems(box, style), []));
test('REQ-651 must-fail: an icon-only, unlabelled or faint Edit control is caught', () => {
  assert.deepEqual(problems(box.replace(/(<Pencil[^>]*\/>)\s*Edit\s*<\/button>/, '$1</button>'), style), ['no icon and word']);
  assert.deepEqual(problems(box.replace('aria-label="Edit value"', ''), style), ['no label']);
  assert.deepEqual(problems(box, style.replace('!text-text-primary', 'text-text-disabled')), ['faint text colour', 'not primary text on the surface']);
});

const tall = (styleSrc) => /export const EDIT_BTN = '[^']*\bmin-h-7\b/.test(styleSrc);
test('REQ-651 REQ-770 must-keep: the shared name and value Edit button is at least 28px tall (min-h-7)', () => assert.ok(tall(style)));
test('REQ-651 REQ-770 must-fail: an Edit button without a 28px floor is caught', () => assert.ok(!tall(style.replace('min-h-7', ''))));
