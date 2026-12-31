import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

test('REQ-650: the Revenue ramp year inputs share the full width in three columns', async () => {
  const m = await loadJsx('./src/components/value/StepEconomics.jsx');
  const html = m.renderToStaticMarkup(m.createElement(m.default, { page: 'ramp', answers: {}, currency: 'USD', projection: null, economics: {}, onEconomics() {}, onCredit() {}, onConfidence() {} }));
  const grid = html.match(/<div data-ramp-years=""[^>]*class="([^"]*)"/);
  assert.ok(grid, 'ramp years grid present');
  assert.match(grid[1], /\bw-full\b/);
  assert.match(grid[1], /\bgrid-cols-3\b/);
  assert.doesNotMatch(grid[1], /minmax\(16rem/);
});
