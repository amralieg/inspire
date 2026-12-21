// Shared bundle for the REQ-659/661 row tests: renders the real components to static markup (no browser).
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
export async function bundle(contents) {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'reqrow-')), 'm.cjs');
  await build({ stdin: { contents, resolveDir: root, loader: 'jsx' }, outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error' });
  return createRequire(import.meta.url)(outfile);
}
