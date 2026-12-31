import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('REQ-1418: the walk layout check counts a clipped Ask-for-SELECT line of the Data grid as clipped', () => {
  const src = readFileSync(new URL('../matrix.mjs', import.meta.url), 'utf8');
  const sel = /const clipped = \[\.\.\.root\.querySelectorAll\('([^']+)'\)\]/.exec(src);
  assert.ok(sel, 'matrix.mjs layout collects clipped elements');
  assert.ok(sel[1].split(',').map((s) => s.trim()).includes('[data-grid-ask]'), 'the Data grid ask line is one of them');
  assert.match(src, /e\.scrollWidth > e\.clientWidth \+ 2/);
});
