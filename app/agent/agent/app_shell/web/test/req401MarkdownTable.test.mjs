// REQ-401: a markdown table in an explanation parses as a table block, never as raw pipe text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { markdownBlocks } from '../src/markdown.js';

const TEXT = '| Sales day | Exception score |\n|---|---|\n| May 11 | 4.79 sigma |\n\nTier: Monitor.';
const tableOf = (blocks) => blocks.find((b) => b.type === 'table');

test('REQ-401: the real parser makes one table with its header and row, and keeps the text after it (must-keep)', () => {
  const blocks = markdownBlocks(TEXT);
  const table = tableOf(blocks);
  assert.ok(table, 'a table block');
  assert.deepEqual(table.head, ['Sales day', 'Exception score']);
  assert.deepEqual(table.rows, [['May 11', '4.79 sigma']]);
  assert.ok(blocks.length >= 2, 'the Tier line stays a block of its own');
});

test('REQ-401: a copy of the parser that does not build a table block leaves raw pipes, and the check catches it (planted must-fail)', async () => {
  const src = fileURLToPath(new URL('../src/markdown.js', import.meta.url));
  const original = readFileSync(src, 'utf8');
  const text = original.replace("open = { type: 'table'", () => "open = { type: 'plain'");
  assert.notEqual(text, original);
  const file = join(mkdtempSync(join(tmpdir(), 'req401-')), 'markdown.mjs');
  writeFileSync(file, text);
  const broken = await import(pathToFileURL(file).href);
  assert.equal(tableOf(broken.markdownBlocks(TEXT)), undefined);
});
