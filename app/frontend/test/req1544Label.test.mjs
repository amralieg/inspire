// REQ-1544: the label "Generate Docs" is "Strategy Docs" everywhere a person reads it. Scans src (and the built bundle when dist exists)
// for the old label in any case. lib/docgen/** and lib/strategyDoc.js are renamed by another row and are left out of this scan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLD = /generate[ _-]?docs?\b(?!\w)|generate documents|re-generate docs/i;
const SKIP = [/src[\\/]lib[\\/]docgen[\\/]/, /src[\\/]lib[\\/]strategyDoc\.js$/];
// Component file names, element ids and the onGenerate prop keep their code names; only words a person reads are scanned.
const CODE_NAME = /GenerateDocs|generate-docs-title|generateDocs/g;
const walk = (dir, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, out); } else if (/\.(jsx?|mjs|css|html)$/.test(e.name)) out.push(p);
  }
  return out;
};
const hits = (files) => files.filter((f) => !SKIP.some((r) => r.test(f))).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
  .map((line, i) => [line.replace(CODE_NAME, ''), i + 1]).filter(([line]) => OLD.test(line)).map(([line, n]) => `${path.relative(root, f)}:${n}: ${line.trim().slice(0, 120)}`));

test('REQ-1544: no "Generate docs" label is left in src', () => {
  assert.deepEqual(hits(walk(path.join(root, 'src'))), []);
});

test('REQ-1544: no "Generate docs" label is left in the built bundle (when dist is built)', (t) => {
  const dist = path.join(root, 'dist');
  if (!fs.existsSync(dist)) return t.skip('dist is not built here; npm run build then run again');
  assert.deepEqual(hits(walk(dist)), []);
});

test('REQ-1544 must-keep: the scan catches the old label and passes the new one', () => {
  assert.ok(OLD.test('Generate docs for 2'));
  assert.ok(OLD.test('Re-generate docs'));
  assert.ok(!OLD.test('Strategy Docs for 2'));
  assert.ok(!OLD.test('Update Strategy Docs'));
});

test('REQ-1544: the agent notebook text a person reads has no "Generate docs" label', () => {
  const nb = path.resolve(root, '..', 'agent', 'agent', 'dbx_inspire_ai_agent.ipynb');
  const lines = fs.readFileSync(nb, 'utf8').split('\n').map((line, i) => [line, i + 1]).filter(([line]) => OLD.test(line));
  assert.deepEqual(lines.map(([line, n]) => `${n}: ${line.trim().slice(0, 120)}`), []);
});
