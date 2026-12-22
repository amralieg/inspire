// REQ-489: a warning icon sits right before the value disclaimer, so the words never show without it. Browser-free: server-renders the real component.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '../src/components/ValueDisclaimer.jsx');
const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server'); const React = require('react');
async function render(entry) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'req489-')), 'm.cjs');
  await build({ entryPoints: [entry], outfile: out, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx' }, nodePaths: [path.join(here, '../node_modules')], logLevel: 'silent' });
  return renderToStaticMarkup(React.createElement(require(out).default));
}
const iconBeforeText = (html) => { const i = html.search(/aria-label="Warning"/), t = html.search(/data-value-disclaimer/); return i >= 0 && t >= 0 && i < t; };
test('REQ-489 must-keep: the real disclaimer renders the warning icon before its text', async () => { assert.ok(iconBeforeText(await render(src))); });
test('REQ-489 must-fail: a temp copy of the component without the icon is caught by the same check', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req489c-'));
  const lib = path.join(dir, '../req489lib'); fs.mkdirSync(lib, { recursive: true });
  const real = fs.readFileSync(src, 'utf8');
  const broken = real.replace(/<AlertTriangle[^>]*\/>/, '').replace("from '../lib/valueLabels'", `from '${path.join(here, '../src/lib/valueLabels')}'`);
  assert.notEqual(broken, real);
  const file = path.join(dir, 'ValueDisclaimer.jsx'); fs.writeFileSync(file, broken);
  assert.equal(iconBeforeText(await render(file)), false);
});
