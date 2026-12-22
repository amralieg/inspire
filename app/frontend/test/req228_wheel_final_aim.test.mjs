import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./ui/wheelScroll.mjs', import.meta.url), 'utf8');
const body = (name) => {
  const from = src.indexOf(`export async function ${name}(`);
  const next = src.indexOf('\nexport ', from + 1);
  return src.slice(from, next < 0 ? undefined : next);
};

test('every wheel step in the helpers re-aims at the region first, so a load-shifted layout cannot send the wheel to the page', () => {
  for (const name of ['wheelToTop', 'wheelToBottom', 'wheelToEnd']) {
    const lines = body(name).split('\n');
    const wheels = lines.map((l, i) => (l.includes('page.mouse.wheel(') ? i : -1)).filter((i) => i >= 0);
    assert.ok(wheels.length >= 1, name);
    for (const i of wheels) assert.match(lines.slice(Math.max(0, i - 2), i).join('\n'), /ensureAim\(/, `${name}: wheel at line ${i} is not preceded by ensureAim`);
  }
});

test('must-keep: the aim check itself is still defined once', () => {
  assert.equal((src.match(/async function ensureAim\(/g) || []).length, 1);
});
