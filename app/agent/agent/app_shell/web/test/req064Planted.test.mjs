import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = new URL('../src/', import.meta.url);
const META = {
  filters: [{ id: 'region_filter', label: 'Region', type: 'multi_select', options: ['North', 'South'] }],
  columns: { list: [{ column: 'region', label: ' region ', type: 'multi_select', options: ['North', 'South'] }], tables: {} },
};
const EMPTY = { range: {}, sel: {}, columns: { list: {}, tables: {} } };

async function load(broken) {
  const dir = mkdtempSync(join(tmpdir(), 'req064-'));
  let code = readFileSync(new URL('filters.js', SRC), 'utf8').replace("from './hub.js'", `from '${new URL('hub.js', SRC).href}'`);
  if (broken) {
    const from = 'export function groupAliases(meta) {';
    assert.ok(code.includes(from));
    code = code.replace(from, 'export function groupAliases(meta) {\n  return {};');
  }
  writeFileSync(join(dir, 'filters.js'), code);
  return import(pathToFileURL(join(dir, 'filters.js')).href);
}

async function topBarReachesColumn(mod) {
  const aliases = mod.groupAliases(META);
  const fromBar = mod.setSelection(EMPTY, 'region_filter', ['North']);
  return JSON.stringify(mod.columnValuesIn(fromBar, null, aliases).region) === JSON.stringify(['North']);
}

test('REQ-064 must-keep: the real filters share the top bar and Work column state', async () => {
  assert.equal(await topBarReachesColumn(await load(false)), true);
});

test('REQ-064 must-fail: a copy with the same-label alias removed lets the two filters disagree', async () => {
  assert.equal(await topBarReachesColumn(await load(true)), false);
});
