import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1204-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueMap } from './src/components/results/ValueMap.jsx'; export { estimateWidth, TAG_HEIGHT } from './src/lib/valueMapTags.js';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const hit = (a, c) => a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3];
const num = (s, k) => Number(new RegExp(`${k}="([-\\d.]+)"`).exec(s)[1]);

function render(scores) {
  const useCases = scores.map((s, i) => ({ No: `AI001UC${String(i + 1).padStart(3, '0')}`, Name: `Case ${i}`, inspire_score: String(s[0]), _domain: 'Customer' }));
  const totals = { run: { totals: [{ currency: 'USD', amount: 1 }] }, use_cases: Object.fromEntries(useCases.map((u, i) => [u.No, { status: 'estimated', amount: scores[i][1], currency: 'USD' }])) };
  return b.renderToStaticMarkup(b.createElement(b.ValueMap, { useCases, valueTotals: totals }));
}

test('REQ-1204: in a dense left cluster no rendered tag sits on a tier name', () => {
  const dense = Array.from({ length: 40 }, (_, i) => [1 + (i % 4) * 0.3, 1e5 + (i % 7) * 1e5]).concat([[9, 9e6]]);
  const html = render(dense);
  const names = ['Invest', 'Plan', 'Explore', 'Investigate'].map((n) => {
    const m = new RegExp(`<text([^>]*)>${n}</text>`).exec(html);
    assert.ok(m, `tier name ${n} drawn`);
    return [num(m[1], 'x'), num(m[1], 'y') - 12, num(m[1], 'x') + n.length * 7.5, num(m[1], 'y') + 4];
  });
  const tags = [...html.matchAll(/<text[^>]*data-map-label="[^"]*"[^>]*>/g)].map((m) => m[0]);
  const text = [...html.matchAll(/data-map-label="[^"]*"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.equal(tags.length, 41);
  const bad = tags.filter((t, i) => { const w = b.estimateWidth(text[i]) + 4; const x = num(t, 'x'), y = num(t, 'y') - 5; return names.some((n) => hit([x - w / 2, y - b.TAG_HEIGHT / 2, x + w / 2, y + b.TAG_HEIGHT / 2], n)); });
  assert.equal(bad.length, 0, `${bad.length} tags on tier names`);
});
