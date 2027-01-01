import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req700c27-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { SignalColumnGapsNote } from './src/components/ResultsInsights.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const render = (results) => b.renderToStaticMarkup(b.createElement(b.SignalColumnGapsNote, { results }));

test('REQ-700-c27 must-keep: a run with signal-column gaps shows the plain note listing each table and its unread columns', () => {
  const html = render({ signal_column_gaps: { 'cat.sch.event_log': ['total_amount'], 'cat.sch.site_list': ['unit_cost', 'latitude', 'longitude', 'case_id'] } });
  assert.match(html, /data-signal-column-gaps/);
  assert.match(html, /Columns no use case uses:/);
  assert.match(html, /2 tables hold important columns \(money, cost, location, case id, email\) that no use case reads, even after a retry/);
  assert.match(html, /cat\.sch\.event_log<\/span>: total_amount/);
  assert.match(html, /cat\.sch\.site_list<\/span>: unit_cost, latitude, longitude, case_id/);
});

test('REQ-700-c27 must-fail: a run with no gap shows no note', () => {
  assert.equal(render({}), '');
  assert.equal(render({ signal_column_gaps: { 'cat.sch.event_log': [] } }), '');
});
