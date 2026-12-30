// REQ-506 (Amr: "how much the business gained ... highly visible at the top next to user name"): the call site. The top bar renders the
// value chip (ValueChip -> chipLines) in the slot directly before the avatar menu, for a page that is not an admin screen. No browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, allSources } from './c138g24_src.mjs';
import { chipLines } from '../src/valueCounter.js';

const SLOT = /<span className="top-value" data-top-value>\{page && !admin && <ValueChip page=\{page\} \/>\}<\/span>\s*<AvatarMenu /;
const chipInTopBar = (appSrc) => SLOT.test(appSrc);
const chipUsesLines = (chipSrc) => /export function ValueChip[\s\S]*chipLines\(/.test(chipSrc);

test('must-fail: a top bar with the chip removed, or moved away from the avatar menu, is caught', () => {
  const app = read('App.jsx');
  assert.equal(chipInTopBar(app.replace(/<ValueChip page=\{page\} \/>/, '')), false);
  assert.equal(chipInTopBar(app.replace('<AvatarMenu ', '<span/><AvatarMenu ')), false);
  assert.equal(chipUsesLines(read('ValueCounter.jsx').replace(/chipLines\(/g, 'madeUp(')), false);
});

test('must-keep: the chip sits right before the avatar menu, is fed by chipLines, and is rendered nowhere else in the shell', () => {
  assert.ok(chipInTopBar(read('App.jsx')), 'ValueChip is in the top bar next to AvatarMenu');
  assert.ok(chipUsesLines(read('ValueCounter.jsx')), 'the chip words come from chipLines');
  const users = allSources().filter(([f, s]) => f !== 'ValueCounter.jsx' && /<ValueChip\b/.test(s)).map(([f]) => f);
  assert.deepEqual(users, ['App.jsx']);
  assert.equal(chipLines({ shown: true, currency: 'USD', mine: { value: 3000 } }, null).value, '+$3,000');
});
