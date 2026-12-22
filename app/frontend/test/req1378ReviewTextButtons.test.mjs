import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const SOURCE = fs.readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');

test('every underlined text button on the Review page carries the 24 px minimum height (must-fail: five did not)', () => {
  const small = [];
  for (const m of SOURCE.matchAll(/className="([^"]*hover:underline[^"]*)"/g)) {
    const head = SOURCE.slice(Math.max(0, m.index - 700), m.index);
    const opener = Math.max(head.lastIndexOf('<button'), head.lastIndexOf('<a '), head.lastIndexOf('<div'), head.lastIndexOf('<span'));
    if (opener >= 0 && head.slice(opener).startsWith('<button') && !/min-h-/.test(m[1])) small.push(m[1]);
  }
  assert.deepEqual(small, []);
});

test('must-keep: the underlined buttons that exist are found by the scan', () => {
  const found = [...SOURCE.matchAll(/className="([^"]*hover:underline[^"]*)"/g)].length;
  assert.ok(found >= 5, `found ${found}`);
});
