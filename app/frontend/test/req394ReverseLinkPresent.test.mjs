// REQ-394 (PRESENT): a link whose reverse exists is the same link. A planted copy that compares one direction only is caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sameLink } from '../src/lib/tableRelationships.js';

const AB = { from: { table: 'm.s.a', column: 'k' }, to: { table: 'm.s.b', column: 'k' } };
const BA = { from: AB.to, to: AB.from };

test('REQ-394: the real sameLink treats the reverse as a duplicate (must-keep)', () => { assert.equal(sameLink(AB, BA), true); });

test('REQ-394: a copy of tableRelationships.js that accepts the reverse as a new link is caught (planted must-fail)', async () => {
  const src = fileURLToPath(new URL('../src/lib/tableRelationships.js', import.meta.url));
  const original = readFileSync(src, 'utf8');
  const scope = pathToFileURL(fileURLToPath(new URL('../src/lib/tableScope.js', import.meta.url))).href;
  const text = original.replace("from './tableScope.js'", () => `from '${scope}'`)
    .replace('return (sameSide(a.from, b.from) && sameSide(a.to, b.to)) || (sameSide(a.from, b.to) && sameSide(a.to, b.from));', () => 'return sameSide(a.from, b.from) && sameSide(a.to, b.to);');
  assert.notEqual(text, original);
  const file = join(mkdtempSync(join(tmpdir(), 'req394-')), 'rel.mjs');
  writeFileSync(file, text);
  const broken = await import(pathToFileURL(file).href);
  assert.equal(broken.sameLink(AB, BA), false, 'the broken copy lets the reverse in');
});
