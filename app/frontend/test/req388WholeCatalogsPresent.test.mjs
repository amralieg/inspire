// REQ-388 (PRESENT): after table picks a saved profile no longer marks the catalog whole. A planted copy that keeps it is caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { wholeCatalogsWithoutPicks } from '../src/lib/catalogList.js';

const verdict = (fn) => ({ afterTablePick: fn(['main'], [], ['main.s.t']), nothingPicked: fn(['main'], [], []) });

test('REQ-388: the real code drops the catalog once a table is picked and keeps it when nothing is picked (must-keep)', () => {
  assert.deepEqual(verdict(wholeCatalogsWithoutPicks), { afterTablePick: [], nothingPicked: ['main'] });
});

test('REQ-388: a copy that keeps the whole catalog after a table pick is caught (planted must-fail)', async () => {
  const src = fileURLToPath(new URL('../src/lib/catalogList.js', import.meta.url));
  const original = readFileSync(src, 'utf8');
  const text = original.replace("from './plural.js'", () => `from '${pathToFileURL(fileURLToPath(new URL('../src/lib/plural.js', import.meta.url))).href}'`).replace('return whole.filter((c) => ![...schemas, ...tables].some(under(c)));', 'return whole;');
  assert.notEqual(text, original);
  const file = join(mkdtempSync(join(tmpdir(), 'req388-')), 'catalogList.mjs');
  writeFileSync(file, text);
  const broken = await import(pathToFileURL(file).href).catch((e) => ({ error: e }));
  if (broken.error) { assert.fail(`the copy must load: ${broken.error.message}`); }
  assert.notDeepEqual(verdict(broken.wholeCatalogsWithoutPicks).afterTablePick, []);
});
