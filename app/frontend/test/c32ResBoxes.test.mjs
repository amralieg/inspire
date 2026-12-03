// RC7W-W3-02/03/04 (REQ-631, REQ-512): the value and score boxes are one size, the value box is red like the Runs page, and the status pill
// sits in the flow under "Per year" so the two never overlap (class-level checks; the rect checks run in the serverless UI suite).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/ValueBox.jsx', import.meta.url), 'utf8');

test('the value box does not resize when Edit shows, so it matches the score box', () => {
  assert.doesNotMatch(src, /\.replace\('h-\[/);
  assert.match(src, /const SZ = inset \? ROW_BOX : BOX;/);
});

test('the value box wears the value colour, not the neutral surface', () => {
  assert.match(src, /const fill = metricStyle\('value'\)\.box;/);
});

test('the status pill is in the flow, never pinned over "Per year"', () => {
  assert.doesNotMatch(src, /absolute bottom-1/);
  assert.match(src, /data-value-tag="" className=\{`mt-1 rounded-full/);
});

// RC7W-W3-08 (REQ-485, T-RES-10): a below-bar row says why, in the words the side panel uses (QualityBarReason).
test('the Results row shows the below-bar reason under the chip', () => {
  const row = readFileSync(new URL('../src/components/results/UseCaseRow.jsx', import.meta.url), 'utf8');
  assert.match(row, /<QualityBarChip uc=\{uc\} \/>\s*<\/div>\s*<QualityBarReason uc=\{uc\}/);
});
