// REQ-779 (Amr): "the value box in the use cases page Must perfectly aligne in size and shape to the inspire score".
// The value box and the Inspire score box render the same width, height, radius and border in every state, and sit on one top edge in the row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r779-'));
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox } from './src/components/ValueBox.jsx'; export { default as InspireScoreBadge } from './src/components/InspireScoreBadge.jsx';`, resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const YEARLY = { verb: 'REDUCE COST', period: 'Per Year', estimated: false, calculated: true, currency: 'USD', total: { unit: 'USD', amount: 2390000 }, parts: [] };
// width, height, radius and border classes of the first box element: the shape the eye compares.
const shape = (h) => {
  const cls = (h.match(/<(?:div|button)[^>]*(?:data-value-box|data-score-box)[^>]*class="([^"]*)"/) || h.match(/<(?:div|button)[^>]*class="([^"]*)"[^>]*(?:data-value-box|data-score-box)/) || [])[1] || '';
  return cls.split(/\s+/).filter((c) => /^(h|w)-\[|^rounded|^border-2$/.test(c)).sort().join(' ');
};

test('REQ-779: the row value box has the size, radius and border of the row score box in every state', () => {
  const score = shape(html(b.InspireScoreBadge, { row: true, score: 8.9 }));
  assert.match(score, /h-\[/); assert.match(score, /w-\[/); assert.match(score, /rounded-xl/); assert.match(score, /border-2/);
  const states = {
    computed: { yearly: YEARLY },
    can_calculate: { canCalculate: true, onCalculate() {} },
    no_data: { yearly: null, summary: null, status: 'no_data' },
  };
  for (const [name, props] of Object.entries(states)) {
    const v = shape(html(b.ValueBox, { inset: true, ...props }));
    assert.equal(v, score, `row value box (${name}) matches the score box shape`);
  }
  assert.equal(shape(html(b.InspireScoreBadge, { row: true, score: null })), score, 'a row with no score keeps the same box');
});

test('REQ-779 must-keep: the card value box matches the card score box, and the row box stays the compact size', () => {
  const cardScore = shape(html(b.InspireScoreBadge, { score: 8.9 }));
  assert.equal(shape(html(b.ValueBox, { yearly: YEARLY })), cardScore);
  assert.notEqual(cardScore, shape(html(b.InspireScoreBadge, { row: true, score: 8.9 })), 'row and card sizes differ');
});

test('REQ-779: the score and value cells of a use case row share one top edge', () => {
  const src = readFileSync(path.join(root, 'src/components/results/UseCaseRow.jsx'), 'utf8');
  const cell = (tag) => src.split('\n').find((l) => l.includes(`<${tag}`) && l.includes('justify-center'));
  assert.match(cell('InspireScoreBadge'), /self-start/);
  assert.match(cell('ValueBox'), /self-start/);
});
