import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/lib/docgen/docStyles.js', import.meta.url), 'utf8');
const body = /export const brandHex = [\s\S]*?\n};/.exec(src);
const brandHex = new Function(`${body[0].replace('export ', '')}; return brandHex;`)();

test('REQ-567: a brand colour typed with or without the hash, in short or long form, is accepted', () => {
  assert.equal(brandHex('1E6FD9'), '#1e6fd9');
  assert.equal(brandHex(' #abc '), '#aabbcc');
  assert.equal(brandHex('#12345'), '');
  assert.equal(brandHex('blue'), '');
});

test('REQ-567: both theme paths read the brand colour through brandHex', () => {
  assert.match(src, /const brand = brandHex\(customHex\)/);
  assert.match(src, /if \(brandHex\(customHex\)\) accents = \[brandHex\(customHex\)/);
});
