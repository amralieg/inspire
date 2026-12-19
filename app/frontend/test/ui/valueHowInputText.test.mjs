// REQ-768 (fix768b): "How we got this number" never shows a figure above 0 as "0".
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'value-how-text-'));
const outfile = path.join(dir, 'value-how.cjs');
await build({ stdin: { contents: "export { inputText } from './src/components/ValueHow.jsx';", resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
const { inputText } = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

test('0.25 hours reads "0.25 h", never "0 h"', () => {
  const t = inputText({ kind: 'hours', value: 0.25, label: 'Hours saved each time', basis: 'x (assumed: please confirm)' }, 'USD');
  assert.match(t, /^0\.25 h Hours saved each time/);
  assert.match(t, /\(assumed: please confirm\)/);
  assert.doesNotMatch(t, /^0 h/);
});

test('a small percent is not rounded to 0%, and whole figures keep their text', () => {
  assert.match(inputText({ kind: 'pct', value: 0.4, label: 'u' }, 'USD'), /^0\.4% u/);
  assert.equal(inputText({ kind: 'hours', value: 2, label: 'h' }, 'USD'), '2 h h');
  assert.equal(inputText({ kind: 'count', value: 1460, label: 'Times' }, 'USD'), '1,460 Times');
  assert.equal(inputText({ kind: 'pct', value: 10, label: 'uplift' }, 'USD'), '10% uplift');
});
