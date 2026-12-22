import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../src/lib/docgen/${p}`, import.meta.url), 'utf8');

test('REQ-566: a PDF page that falls back to JPEG keeps text crisp at 200% (scale 2 or more, quality 0.8 or more)', () => {
  const raster = read('agentPdf.js').match(/PDF_RASTER = \{ scale: ([\d.]+), type: 'image\/jpeg', quality: ([\d.]+) \}/);
  assert.ok(Number(raster[1]) >= 2);
  assert.ok(Number(raster[2]) >= 0.8);
  const dflt = read('pngIndexed.js').match(/rasterPage\(rasterize, svg, scale, jpeg = \{ quality: ([\d.]+) \}\)/);
  assert.ok(Number(dflt[1]) >= 0.8);
});
