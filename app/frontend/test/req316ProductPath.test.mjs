import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchTableScopeText } from '../src/lib/tableScope.js';

const T = 'main.s.orders';
const SRC = fileURLToPath(new URL('../src/lib/tableScope.js', import.meta.url));
const PICKED = { [T]: true };
const noFilter = { [T]: { columns: ['brand_name'], rows: [] } };

test('REQ-316: a label typed with a picked table and no row filter reaches the run launch text, never silently dropped', () => {
  const sent = JSON.parse(launchTableScopeText(noFilter, PICKED, 'Tokyo Tidbits'));
  assert.equal(sent.use_case_label, 'Tokyo Tidbits');
});

test('REQ-316 must-fail: a copy of the module that sends the label only with a row filter drops it on the same input', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'req316-'));
  const src = readFileSync(SRC, 'utf8');
  const from = 'if (labelText) out[USE_CASE_LABEL_KEY] = labelText;';
  assert.ok(src.includes(from));
  const file = join(dir, 'tableScope.mjs');
  writeFileSync(file, src.replace(from, 'if (labelText && Object.keys(out).length) out[USE_CASE_LABEL_KEY] = labelText;'));
  const mod = await import(pathToFileURL(file).href);
  rmSync(dir, { recursive: true, force: true });
  assert.equal(mod.launchTableScopeText(noFilter, PICKED, 'Tokyo Tidbits'), '');
});

test('REQ-316 call site: the launch builds 17_table_scope from the label through launchTableScopeText', () => {
  const page = readFileSync(fileURLToPath(new URL('../src/pages/LaunchPage.jsx', import.meta.url)), 'utf8');
  assert.match(page, /launchTableScopeText\(tableScopes, scope,\s*useCaseLabelOf\(dataFilterLabel, tableScopes, scopeTables\)\)/);
  assert.match(page, /finalParams\['17_table_scope'\] = tableScopeText/);
});
