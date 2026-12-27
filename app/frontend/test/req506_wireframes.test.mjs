import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../../../wireframes/', import.meta.url));
const VOID = new Set(['meta', 'br', 'img', 'input', 'link', 'hr', 'polyline']);
const REQUIRED = ['agentic-chat', 'gain-top', 'user', 'gamify', 'buttons', 'list', 'comparison', 'chart'];

function balanced(html) {
  const stack = [];
  for (const m of html.replace(/<!doctype[^>]*>/i, '').matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi)) {
    const [, close, name, self] = m;
    const tag = name.toLowerCase();
    if (VOID.has(tag) || self) continue;
    if (!close) { stack.push(tag); continue; }
    if (stack.pop() !== tag) return false;
  }
  return stack.length === 0;
}

for (const v of ['a', 'b', 'c']) {
  test(`REQ-506 wireframe ${v} exists, parses and shows the required elements`, () => {
    const file = `${dir}req506_${v}.html`;
    assert.ok(existsSync(file), `${file} exists`);
    const html = readFileSync(file, 'utf8');
    assert.ok(/^<!doctype html>/i.test(html) && /<\/html>\s*$/.test(html), 'is a full HTML document');
    assert.ok(balanced(html), 'tags are balanced');
    assert.ok(!/(src|href)=["']?(https?:)?\/\//i.test(html) && !/url\(\s*["']?(https?:)?\/\//i.test(html) && !/<script/i.test(html), 'no external assets or scripts');
    for (const el of REQUIRED) assert.ok(html.includes(`data-wf="${el}"`), `shows ${el}`);
    assert.ok((html.match(/data-wf="tabs"[^>]*>(.*?)<\/nav>/s)?.[1].match(/<b/g) || []).length <= 3, 'at most 3 tabs: very simple');
    assert.ok(/gain/i.test(html.match(/data-wf="gain-top"[\s\S]*?<\/div>/)?.[0] || ''), 'business gain is shown at the top');
    assert.ok(html.includes('data-wf="leaderboard"') || /streak/i.test(html), 'gamification across users or streaks');
  });
}

test('the three wireframes are distinct designs', () => {
  const bodies = ['a', 'b', 'c'].map((v) => readFileSync(`${dir}req506_${v}.html`, 'utf8'));
  assert.equal(new Set(bodies).size, 3);
});
