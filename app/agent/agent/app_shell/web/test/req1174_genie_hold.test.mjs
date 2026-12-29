// REQ-1174 (REQ-092): "Screen stays closed". The closed flag was read at landing but never written; choosing Screen sets it, choosing Genie clears it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genieClosed, holdGenie } from '../src/genieHold.js';

const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('REQ-1174: choosing Screen closes Genie for the session, choosing Genie opens it again', () => {
  const s = store();
  assert.equal(genieClosed(s), false, 'a new session lands on Genie');
  holdGenie(true, s);
  assert.equal(genieClosed(s), true, 'Screen chosen: a reload or bare link stays on Screen');
  holdGenie(false, s);
  assert.equal(genieClosed(s), false, 'Genie chosen: the flag is cleared');
});

test('REQ-1174: storage that throws is treated as not closed and never throws', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  assert.equal(genieClosed(broken), false);
  assert.doesNotThrow(() => holdGenie(true, broken));
});

import { readFileSync } from 'node:fs';

test('REQ-1174: App.jsx wires the flag, showScreen sets it and showGenie and openGenie clear it', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /const showScreen = \(\) => \{ holdGenie\(true\);/);
  assert.match(app, /const showGenie = \(\) => \{ holdGenie\(false\);/);
  assert.match(app, /const openGenie = \(\) => \{[^\n]*holdGenie\(false\);/);
});
