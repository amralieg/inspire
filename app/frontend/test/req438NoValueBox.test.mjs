// REQ-438: with no value yet the box beside the score is still there, the same size, for a person who cannot calculate. Renders the real ValueBox.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req438-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox, BOX, ROW_BOX } from './src/components/ValueBox.jsx';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (props) => b.renderToStaticMarkup(b.createElement(b.ValueBox, props));

test('REQ-438: a viewer who cannot calculate still sees a value box, in the size of the score box, saying there is no value yet', () => {
  const h = html({ canCalculate: false });
  assert.match(h, /data-value-box-state="none"/);
  assert.match(h, /No value yet/);
  assert.ok(h.includes(b.BOX));
  assert.ok(html({ readOnly: true, canCalculate: true }).includes('No value yet'));
  assert.ok(html({ canCalculate: false, inset: true }).includes(b.ROW_BOX));
});
test('REQ-438 must-keep: a person who can calculate still gets the Calculate button', () => {
  const h = html({ canCalculate: true });
  assert.match(h, /data-value-calculate/);
  assert.doesNotMatch(h, /No value yet/);
});
