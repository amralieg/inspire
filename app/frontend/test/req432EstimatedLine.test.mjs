import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r432-'));
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox } from './src/components/ValueBox.jsx';`, resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (props) => b.renderToStaticMarkup(b.createElement(b.ValueBox, props));
const yearly = (calculated) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, calculated, total: { unit: 'USD', amount: 15000000 }, parts: [] });

test('REQ-432: an estimated value line shows (estimated) visibly between the number and Per year', () => {
  const h = html({ yearly: yearly(false) });
  const q = h.match(/<span data-value-qualifier="" class="([^"]*)">([^<]*)<\/span>/);
  assert.ok(q, 'qualifier rendered');
  assert.equal(q[2], '(estimated)');
  assert.doesNotMatch(q[1], /sr-only/);
  assert.ok(h.indexOf('data-value-amount') < h.indexOf('data-value-qualifier') && h.indexOf('data-value-qualifier') < h.indexOf('data-value-period'));
});
