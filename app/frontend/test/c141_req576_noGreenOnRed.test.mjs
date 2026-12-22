import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-576: the run value card never puts a green dot beside the red value figure', () => {
  const src = readFileSync(new URL('../src/components/results/RunHeader.jsx', import.meta.url), 'utf8');
  const card = src.slice(src.indexOf('function ValueCard'));
  assert.match(card, /text-db-red-fg/);
  const dot = card.match(/data-run-dot[^\n]*/)[0];
  assert.doesNotMatch(dot, /success|green/);
});
