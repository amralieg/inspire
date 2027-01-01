import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const tmp = mkdtempSync(join(tmpdir(), 'req578-'));
async function load() {
  const entry = `import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { Piece } from ${JSON.stringify(join(process.cwd(), 'src/components/match/MatchResultsPanel.jsx'))};
export const draw = (props) => renderToStaticMarkup(createElement('ul', null, createElement(Piece, props)));`;
  const res = await build({ stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'silent' });
  const file = join(tmp, 'm.cjs');
  writeFileSync(file, res.outputFiles[0].text);
  return createRequire(import.meta.url)(file);
}

const report = { input_no: 1 };
const missing = { piece_no: 2, requirement: 'weekly sales by region', status: 'missing', confidence: 35, evidence: [{ table: 'main.sales.orders', columns: ['region', 'amount'], why: 'closest table' }], gap: 'no weekly grain' };
const partial = { ...missing, piece_no: 3, status: 'partial', confidence: 60 };
const matched = { piece_no: 1, requirement: 'orders per day', status: 'matched', confidence: 92, evidence: [{ table: 'main.sales.orders', columns: ['order_date'], why: 'one row per order' }] };
const decisions = (html) => [...html.matchAll(/data-match-decision="([a-z_]+)"/g)].map((m) => m[1]);

test('REQ-578 the Match result shows, per piece, its status, confidence, table, columns and gap', async () => {
  const { draw } = await load();
  const html = draw({ report, piece: partial, onChoose: () => {} });
  assert.match(html, /weekly sales by region/);
  assert.match(html, /60% sure/);
  assert.match(html, /main\.sales\.orders/);
  assert.match(html, /region, amount/);
  assert.match(html, /Gap: no weekly grain/);
});

test('REQ-578 a missing or partial piece offers Keep and Drop, and Match to known data only when the piece has a known data option', async () => {
  const { draw } = await load();
  assert.deepEqual(decisions(draw({ report, piece: missing, onChoose: () => {} })).sort(), ['drop', 'keep']);
  const known = { ...missing, known_data_option: { table: 'main.prod.sales_weekly', columns: ['region', 'week', 'amount'] } };
  const html = draw({ report, piece: known, onChoose: () => {} });
  assert.deepEqual(decisions(html).sort(), ['drop', 'keep', 'use_known_data']);
  assert.match(html, /main\.prod\.sales_weekly/);
});

test('REQ-578 a matched piece and a read-only view offer no choice', async () => {
  const { draw } = await load();
  assert.deepEqual(decisions(draw({ report, piece: matched, onChoose: () => {} })), []);
  assert.deepEqual(decisions(draw({ report, piece: missing })), []);
  assert.match(draw({ report, piece: matched }), /92% sure/);
});

test('REQ-578 the chosen decision is the pressed one', async () => {
  const { draw } = await load();
  const html = draw({ report, piece: missing, chosen: 'drop', onChoose: () => {} });
  assert.match(html, /data-match-decision="drop"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-match-decision="drop"/);
  assert.match(html, /data-match-decision="keep"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-match-decision="keep"/);
});
