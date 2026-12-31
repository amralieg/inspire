import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1540d-'));
const DEEP = { formula: 'Tickets each year times the minutes saved times the cost of a minute.',
  inputs: [{ name: 'tickets_per_year', value: 12000, source: 'data' }, { name: 'minutes_saved', value: 6, source: 'assumption' }],
  ramp: [0.25, 0.6, 1], cost: 40000, low: 30000, expected: 65000, high: 90000 };
async function render() {
  const outfile = path.join(dir, 'vb.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { DeepValue } from './src/components/ValueBox.jsx';", resolveDir: root, loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  return b.renderToStaticMarkup(b.createElement(b.DeepValue, { deep: DEEP }));
}
const sentences = (html) => html.replace(/<\/(p|li)>/g, '. ').replace(/<[^>]+>/g, ' ').split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter((s) => s && s !== '.');

test('REQ-1540 the card formula block uses plain words and every sentence is complete and at most 20 words', async () => {
  const html = await render();
  const text = html.replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(text, /\bRamp\b|\bexpected\b.*\bhigh\b|\bLow\b/);
  for (const s of sentences(html)) assert.ok(s.split(/\s+/).length <= 20, s);
  for (const n of ['30,000', '65,000', '90,000', '25%', '60%', '100%', '40,000']) assert.ok(text.includes(n), n);
  assert.match(text, /most likely/);
  assert.doesNotMatch(text, /driven by\.|\.\.\./);
});
test('REQ-1540 the formula block is shown by the use case card', () => {
  assert.match(readFileSync(new URL('../src/components/UseCaseCard.jsx', import.meta.url), 'utf8'), /<DeepValue deep=/);
});
