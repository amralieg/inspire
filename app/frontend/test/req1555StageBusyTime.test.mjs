import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const real = path.join(root, 'src/components/monitor/StageDurationsDialog.jsx');
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1555-'));
let n = 0;
async function stageDurationsFrom(file) {
  const outfile = path.join(dir, `b${n++}.cjs`);
  await build({ entryPoints: [file], bundle: true, platform: 'node', format: 'cjs', outfile, nodePaths: [path.join(root, 'node_modules')], logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  return createRequire(import.meta.url)(outfile).stageDurationsOf;
}

const T0 = Date.parse('2026-12-20T10:00:00Z');
const at = (min, sec = 0) => new Date(T0 + min * 60000 + sec * 1000).toISOString();
const step = (stage_name, last_updated) => ({ stage_name, last_updated });
const FIXTURE = [
  step('Generation', at(0)), step('Generation', at(1)),
  step('Review', at(2)), step('Review', at(2, 20)), step('Review', at(49, 0)), step('Review', at(49, 30)),
];
const ms = (rows, name) => rows.find((r) => r.name === name).ms;

test('REQ-1555 must-keep: a stage with a 47-minute idle gap counts busy time only', async () => {
  const rows = (await stageDurationsFrom(real))(FIXTURE);
  assert.equal(ms(rows, 'Review'), 50000);
  assert.equal(ms(rows, 'Generation'), 60000);
});

test('REQ-1555 must-fail: a planted copy that takes first-to-last write reports the 47 minutes', async () => {
  const src = readFileSync(real, 'utf8')
    .replace(/from '(\.\.?\/[^']+)'/g, (m, p) => `from ${JSON.stringify(path.resolve(path.dirname(real), p))}`)
    .replace(/for \(let i = 1; i < times\.length; i\+\+\) if \([^\n]*\n/, 'ms = times[times.length - 1] - times[0];\n');
  const planted = path.join(dir, 'Planted.jsx');
  writeFileSync(planted, src);
  const rows = (await stageDurationsFrom(planted))(FIXTURE);
  assert.ok(ms(rows, 'Review') > 40 * 60000, `got ${ms(rows, 'Review')}`);
});
