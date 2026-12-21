// REQ-506: the generated App is simple: no side rail, one top bar (switcher, Screen | Genie, avatar menu), Settings and the extras behind the avatar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allSources, read, words } from './c138g24_src.mjs';

const RAIL = /data-rail|className="side"|<nav[^>]*side/;
const hasRail = (sources) => sources.filter(([, s]) => RAIL.test(s)).map(([f]) => f);

test('must-fail: a planted side rail is caught', () => {
  assert.deepEqual(hasRail([...allSources(), ['Planted.jsx', '<nav className="side" data-rail="">']]), ['Planted.jsx']);
});

test('must-keep: no side rail; the top bar has the Screen | Genie switch and the avatar menu; the menu holds theme, tour and Settings', () => {
  assert.deepEqual(hasRail(allSources()), []);
  const app = read('App.jsx');
  assert.match(app, /data-mode-switch/);
  assert.match(app, /AvatarMenu/);
  const menu = read('AvatarMenu.jsx');
  assert.ok(words(menu).some((w) => /Take the tour/.test(w)));
  assert.match(menu, /place\('settings'\)/);
  assert.match(menu, /Switch to/);
});
