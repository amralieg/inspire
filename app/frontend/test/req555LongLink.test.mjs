import test from 'node:test';
import assert from 'node:assert/strict';
import { link } from '../src/lib/docgen/xlsxDoc.js';

test('REQ-555: the Excel ID link stays a link when the address is too long for a formula', () => {
  const short = link('https://app.example/x', 'UC-1');
  assert.ok(short.value.formula.startsWith('HYPERLINK('));
  const long = link(`https://app.example/${'a'.repeat(300)}`, 'UC-1');
  assert.equal(long.value.text, 'UC-1');
  assert.ok(long.value.hyperlink.length > 255);
  assert.equal(long.value.formula, undefined);
  assert.deepEqual(link('', 'UC-1'), { value: 'UC-1' });
});
