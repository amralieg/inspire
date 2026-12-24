import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

test('REQ-780 no ROI card, runRoi export or ROI page wiring remains in the frontend source', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
  const hits = [];
  const walk = (d) => readdirSync(d).forEach((n) => {
    const p = join(d, n);
    if (statSync(p).isDirectory()) return walk(p);
    if (!/\.(jsx?|mjs)$/.test(n)) return;
    if (/\brunRoi\b|\bRoiCard\b|data-run-roi|Expected ROI/.test(readFileSync(p, 'utf8'))) hits.push(p.slice(root.length));
  });
  walk(root);
  assert.deepEqual(hits, []);
});
