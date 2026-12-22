// REQ-441: a use case in a bulk value run says on its own box whether it is waiting in line or calculating. Renders the real ValueBox.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req441-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox } from './src/components/ValueBox.jsx';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (props) => b.renderToStaticMarkup(b.createElement(b.ValueBox, { canCalculate: true, onCalculate() {}, ...props }));
const filled = { yearly: { verb: 'Save', total: { unit: 'USD', amount: 1200 }, calculated: true } };

test('REQ-441: a use case waiting in the run says so on its box', () => {
  const h = html({ queued: true });
  assert.match(h, /data-value-phase/);
  assert.match(h, /Waiting in line/);
  assert.doesNotMatch(h, /Calculate value/);
});
test('REQ-441: the use case being calculated says so on its box, with a value already shown too', () => {
  assert.match(html({ calculating: true }), /Calculating…/);
  const h = html({ ...filled, calculating: true });
  assert.match(h, /data-value-phase[^>]*>Calculating…/);
});
test('REQ-441 must-keep: a use case outside any run shows the usual box', () => {
  assert.match(html({}), /Calculate value/);
  assert.doesNotMatch(html(filled), /data-value-phase/);
});
