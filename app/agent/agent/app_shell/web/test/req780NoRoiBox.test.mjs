import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/KindParts.jsx', import.meta.url), 'utf8');

test('REQ-780: an effect card shows ROI only when the use case maps an ROI column, never a default ROI box', () => {
  assert.doesNotMatch(source, /cols\.roi\?\.label \|\| 'ROI'/);
  assert.match(source, /cols\.roi && <div><dt>\{cols\.roi\.label\}/);
});
