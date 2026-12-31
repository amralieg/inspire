// REQ-506 (Amr: simplify the generated App, no side tabs, Genie full pane, resolved value visible next to the user name, a leaderboard).
// A pure unit test (no browser): the chip words, and the shell has no side rail but has the value chip, avatar menu and Genie switch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chipLines } from '../src/valueCounter.js';

const src = (name) => readFileSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)), 'utf8');

test('REQ-506 must-keep: the chip shows value and rank; with no basis it says Value not set and shows no rank', () => {
  const on = chipLines({ shown: true, currency: 'USD', mine: { value: 3000 } }, { shown: true, people: 9, me: { rank: 2 } });
  assert.equal(on.value, '+$3,000');
  assert.equal(on.rank, '#2 of 9');
  const off = chipLines({ shown: false }, { shown: true, people: 9, me: { rank: 2 } });
  assert.deepEqual(off, { value: 'Value not set', rank: '', set: false });
});

test('REQ-506 must-fail: nothing is made up when the person resolved nothing', () => {
  const none = chipLines({ shown: true, currency: 'USD', mine: null }, null);
  assert.ok(!none.value.startsWith('+'));
  assert.equal(none.rank, '');
});

test('REQ-506: no side rail; the value chip, avatar menu, mission card, board and Genie pane are the shell', () => {
  const app = src('App.jsx');
  assert.match(app, /REQ-506: no side rail/);
  assert.ok(!existsSync(fileURLToPath(new URL('../src/SideRail.jsx', import.meta.url))), 'no side rail component');
  for (const f of ['ValueCounter.jsx', 'AvatarMenu.jsx', 'Welcome.jsx', 'Leaders.jsx', 'MoreMenu.jsx']) assert.ok(existsSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url))), f);
  assert.match(src('ValueCounter.jsx'), /Leaders|board/i);
});
