import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;

async function load() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'c141-609-'));
  const outfile = path.join(dir, 'b.cjs');
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { RunValueLine } from './src/components/ValueTotalsPanel.jsx';", resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
  });
  const m = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return (props) => m.renderToStaticMarkup(m.createElement(m.RunValueLine, props)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

test('REQ-609: the consultation cost counts the run\'s own use cases, not the valued ones', async () => {
  const render = await load();
  const value = { n: 3, n_calculated: 3, n_mvps: 0, n_docs: 0, totals: [{ currency: 'USD', amount: 1000 }] };
  const valued = render({ value });
  const all = render({ value, useCaseCount: 32 });
  assert.match(valued, /\$4\.5K/);
  assert.match(all, /\$48K/);
});
