import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req497row-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { RunValue } from './src/components/BuildNext.jsx';
export { runOf } from '../backend/lib/valueTotals.js';
export { versionOf } from '../backend/lib/valueAnswers.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const saved = (calculated) => b.versionOf({
  version: 1,
  answers: JSON.stringify({ shape: 2, currency: 'USD', attribution_pct: 100, calculated, plan: { basis: 'use_case', table: 'main.s.a', case_filter: null, groups: [{ g: 'a' }] } }),
  yearly: JSON.stringify({ verb: 'REDUCE COST', currency: 'USD', calculated, estimated: !calculated, total: { unit: 'USD', amount: 3e6 }, parts: [{ id: 'p', label: 'Saved', verb: 'REDUCE COST', amount: 3e6 }] }),
});
const rowAfterReload = (calculated) => {
  const out = b.runOf({ ids: ['N01-U01'], saved: new Map([['N01-U01', saved(calculated)]]), estimates: {}, measured: {}, noTable: new Set() });
  return b.renderToStaticMarkup(b.createElement(b.RunValue, { row: { id: 'N01-U01', value: out.use_cases['N01-U01'] } })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
};

test('REQ-497: the Build-next row reads Reviewed calculation for an accepted value after reload', () => {
  const text = rowAfterReload(true);
  assert.match(text, /\(Reviewed calculation\)/);
  assert.doesNotMatch(text, /Provisional estimate/);
});

test('REQ-497: the Build-next row reads Provisional estimate for an unaccepted value after reload', () => {
  const text = rowAfterReload(false);
  assert.match(text, /\(Provisional estimate\)/);
  assert.doesNotMatch(text, /Reviewed calculation/);
});
