// REQ-350 (Amr 16 Nov): the generated App's navigation shows no Agent link: the avatar menu and the top bar name no Agent entry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, words } from './c138g24_src.mjs';

const agentLinks = (src) => words(src).filter((w) => /\bagent\b/i.test(w));

test('must-fail: a planted Agent menu entry is caught', () => {
  assert.deepEqual(agentLinks(`${read('AvatarMenu.jsx')}<button role="menuitem">Agent</button>`), ['Agent']);
});

test('must-keep: the avatar menu and the top bar name no Agent entry', () => {
  assert.deepEqual(agentLinks(read('AvatarMenu.jsx')), []);
  const app = read('App.jsx');
  const bar = app.slice(app.indexOf('<header'), app.indexOf('</header>'));
  assert.ok(bar.length > 100, 'the top bar source was found');
  assert.deepEqual(agentLinks(bar), []);
});
