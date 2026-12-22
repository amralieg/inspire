import test from 'node:test';
import assert from 'node:assert/strict';
import { icon, ICONS } from '../src/lib/docgen/designs/infog/icons.js';

test('REQ-574: an icon name the library does not hold draws the fallback icon and never writes the unknown name into the SVG', () => {
  const svg = icon('bad"name<x', 0, 0, 24, '#000');
  assert.ok(!svg.includes('bad'));
  assert.match(svg, /data-icon="sparkles"/);
  assert.ok(svg.includes(ICONS.sparkles));
});

test('REQ-574: a known icon keeps its own name', () => {
  assert.match(icon('database', 0, 0, 24, '#000'), /data-icon="database"/);
});
