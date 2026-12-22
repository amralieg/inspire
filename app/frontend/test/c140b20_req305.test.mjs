import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pickedTableNames } from '../src/lib/tableScope.js';

const scopes = { 'main.sales.orders': { rows: [] }, 'main.sales.items': { rows: [] }, 'other.x.y': { rows: [] } };
const picks = { tables: ['main.sales.orders'] };

async function leaky() {
  const src = readFileSync(new URL('../src/lib/tableScope.js', import.meta.url), 'utf8');
  const planted = src.replace('if (!seen.has(key) && under(key))', 'if (!seen.has(key))');
  assert.notEqual(planted, src, 'the planted copy differs from the real module');
  const file = join(mkdtempSync(join(tmpdir(), 'req305-')), 'tableScope.mjs');
  writeFileSync(file, planted);
  return import(pathToFileURL(file).href);
}

test('REQ-305 must-fail: a copy that lists every scoped table is caught', async () => {
  const bad = await leaky();
  assert.notDeepEqual(bad.pickedTableNames(scopes, picks), ['main.sales.orders']);
});

test('REQ-305 must-keep: Data Filters lists exactly the picked table, not the other scoped tables', () => {
  assert.deepEqual(pickedTableNames(scopes, picks), ['main.sales.orders']);
  assert.deepEqual(pickedTableNames(scopes, { schemas: ['main.sales'] }).sort(), ['main.sales.items', 'main.sales.orders']);
});
