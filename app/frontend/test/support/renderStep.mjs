import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'step-'));
let n = 0;

export async function load(entry, name = 'default') {
  const outfile = path.join(dir, `b${n++}.cjs`);
  await build({ stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { ${name} as C } from ${JSON.stringify(entry)};`, resolveDir: root, loader: 'jsx', sourcefile: 'x.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, nodePaths: [path.join(root, 'node_modules')], logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b.C, props));
}

export function stubFile(source) {
  const file = path.join(dir, `Stub${n++}.jsx`);
  writeFileSync(file, source);
  return file;
}

export function stepCopy(html) {
  const pick = (attr) => [...html.matchAll(new RegExp(`<p data-step-${attr}=""[^>]*>([^<]*)</p>`, 'g'))].map((m) => m[1]);
  const text = [...pick('question'), ...pick('explainer'), ...pick('example')];
  return { text, words: text.join(' ').split(/\s+/).filter(Boolean).length, sentences: text.flatMap((t) => t.split(/(?<=[.?!])\s+/)) };
}
