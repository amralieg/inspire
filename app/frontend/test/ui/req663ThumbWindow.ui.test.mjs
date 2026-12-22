import test from 'node:test';
import assert from 'node:assert/strict';
import { topWindow } from '../../src/lib/docgen/docSvg.js';

const svg = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="x"><g/></svg>`;

test('REQ-663: a tall page is cut to a 4:3 window of its top', () => {
  const out = topWindow(svg(800, 3000));
  assert.match(out, /viewBox="0 0 800 600"/);
  assert.match(out, / height="600"/);
});

test('REQ-663: a page shorter than the window is kept whole, never padded with blank', () => {
  const out = topWindow(svg(800, 400));
  assert.match(out, /viewBox="0 0 800 400"/);
  assert.match(out, / height="400"/);
});
