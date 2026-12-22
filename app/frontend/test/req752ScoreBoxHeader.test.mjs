// REQ-752-c27 (Amr: "no value box" + "Score box (Recommended)"): the built use case header shows the Inspire score in a score box, never a value box.
// Each check holds on the real ImplementPage source (must-keep) and fails on a planted mutation (must-fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
const start = source.indexOf('<header data-pinned-name');
const header = source.slice(start, source.indexOf('</header>', start));

// A score box is a StatBox of metric score fed by the row's Inspire score, hooked as data-score-box; a value box is any other StatBox metric.
const scoreBoxOnly = (h) => h.length > 0
  && /<StatBox metric="score"[^>]*value=\{row\.inspire\.toFixed\(1\)\}[^>]*'data-score-box'/.test(h)
  && !/<StatBox metric="value"|<ValueBox|data-value-box/.test(h);

test('REQ-752-c27 must-keep: the built use case header has the score box fed by the Inspire score and no value box', () => {
  assert.ok(header.length > 0, 'the header block is found');
  assert.ok(scoreBoxOnly(header));
});

test('REQ-752-c27 must-fail: a value box, a score box fed by the value, or a missing score box is rejected', () => {
  assert.equal(scoreBoxOnly(header.replace('<StatBox metric="score"', '<StatBox metric="value"')), false, 'score box turned into a value box');
  assert.equal(scoreBoxOnly(header.replace('row.inspire.toFixed(1)', 'row.value')), false, 'score box fed by the value');
  assert.equal(scoreBoxOnly(`${header}<ValueBox />`), false, 'a value box added');
  assert.equal(scoreBoxOnly(header.replace(/<StatBox metric="score"[^\n]*\/>/, '')), false, 'score box removed');
});
