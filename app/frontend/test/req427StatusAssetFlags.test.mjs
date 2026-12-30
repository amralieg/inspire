// REQ-427-status: each use case card shows App, Dashboard and Lakebase (and Genie) as Yes or No from what Inspire recorded; the DBU half is withdrawn (REQ-459).
// Rows of the tracking table go through the server's assetFlagsView, the result is rendered by the card's UseCaseAssets component.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req427-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { default as UseCaseAssets } from './src/components/UseCaseAssets.jsx';
export { assetFlagsView } from '../backend/lib/useCaseAssets.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const OWNER = ['owner', 'example.com'].join('@');
const row = (id, extra = {}) => ({ session_id: '42', use_case_id: id, spec_version: 1, status: 'ready', created_by: OWNER, updated_at: '2026-11-12T04:00:00Z', spec_json: '{}', asset_status: JSON.stringify({}), ...extra });
const history = [
  row('N01-U01', { app_name: 'a', app_url: 'https://a.example.com', dashboard_id: 'd1', lakebase_project_id: 'lb1' }),
  row('N01-U02', { dashboard_id: 'd2' }),
  row('N01-U03', { status: 'failed' }),
];
const cardOf = (id) => b.renderToStaticMarkup(b.createElement(b.UseCaseAssets, { useCaseId: id, flags: b.assetFlagsView(history)[id] || {} }));
const cells = (html) => Object.fromEntries([...html.matchAll(/data-asset="(\w+)" data-built="(yes|no)"/g)].map((m) => [m[1], m[2]]));

test('REQ-427-status must-keep: a built use case reads App, Dashboard, Lakebase Yes; a dashboard-only one reads the rest No; no DBU text', () => {
  const built = cardOf('N01-U01');
  assert.deepEqual(cells(built), { app: 'yes', dashboard: 'yes', lakebase: 'yes', genie: 'no' });
  assert.match(built, /Lakebase: <span class="font-medium text-text-primary">Yes/);
  assert.deepEqual(cells(cardOf('N01-U02')), { app: 'no', dashboard: 'yes', lakebase: 'no', genie: 'no' });
  assert.deepEqual(cells(cardOf('N01-U03')), { app: 'no', dashboard: 'no', lakebase: 'no', genie: 'no' });
  for (const id of ['N01-U01', 'N01-U02', 'N01-U03']) assert.doesNotMatch(cardOf(id), /DBU/i);
});
