import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const require = createRequire(import.meta.url);

export async function bundleOf(contents, mutation) {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'mut-')), 'b.cjs');
  const plugin = { name: 'mutate', setup(b) {
    if (!mutation) return;
    b.onLoad({ filter: mutation.filter }, (a) => {
      const text = readFileSync(a.path, 'utf8');
      if (!text.includes(mutation.from)) throw new Error('mutation anchor missing');
      return { contents: text.replace(mutation.from, mutation.to), loader: mutation.loader || 'jsx' };
    });
  } };
  await build({ stdin: { contents, resolveDir: root, loader: 'js' }, bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent',
    jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin] });
  return require(outfile);
}
