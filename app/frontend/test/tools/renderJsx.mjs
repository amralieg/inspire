import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const dir = mkdtempSync(join(tmpdir(), 'jsx-'));
let n = 0;

export async function loadJsx(file) {
  const entry = `import * as M from ${JSON.stringify(file)}; export const mod = M;
import { renderToStaticMarkup } from 'react-dom/server';
export { renderToStaticMarkup };
export { createElement } from 'react';`;
  const res = await build({ stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'silent' });
  const out = join(dir, `m${n++}.cjs`);
  writeFileSync(out, res.outputFiles[0].text);
  const r = createRequire(import.meta.url)(out);
  return { ...r.mod, renderToStaticMarkup: r.renderToStaticMarkup, createElement: r.createElement };
}
