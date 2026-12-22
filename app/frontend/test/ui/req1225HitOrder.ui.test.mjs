import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;

test('REQ-1225: a big bubble never sits above a small point, so every point keeps its 24 px hit area', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r1225o-'));
  const outfile = path.join(dir, 'b.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueMap } from './src/components/results/ValueMap.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  const useCases = [{ No: '1', Name: 'Small', _domain: 'D', inspire_score: 5 }, { No: '2', Name: 'Large', _domain: 'D', inspire_score: 5 }, { No: '3', Name: 'Middle', _domain: 'D', inspire_score: 5 }];
  const valueTotals = { use_cases: { 2: { status: 'ok', amount: 1000, currency: 'USD' }, 3: { status: 'ok', amount: 100, currency: 'USD' } } };
  const out = b.renderToStaticMarkup(b.createElement(b.ValueMap, { useCases, valueTotals }));
  const order = [...out.matchAll(/<circle[^>]*data-map-point[^>]*data-use-case-no="(\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['2', '3', '1']);
});
