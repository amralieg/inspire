import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../../wireframes/', import.meta.url));
const ROI = /\bROI\b|return on investment/i;
const offenders = (named) => named.filter(([, text]) => text.split('\n').some((line) => ROI.test(line))).map(([name]) => name);

test('REQ-780: no wireframe of the App shows an ROI box or ROI text', () => {
  const named = fs.readdirSync(dir).filter((f) => /\.html?$/.test(f)).map((f) => [f, fs.readFileSync(`${dir}${f}`, 'utf8')]);
  assert.ok(named.length >= 3, 'the scan covers the wireframes');
  assert.deepEqual(offenders(named), []);
});

test('REQ-780 must-fail: a wireframe with an ROI box is caught', () => {
  assert.deepEqual(offenders([['a.html', '<div>ok</div>'], ['b.html', '<div class="box"><dt>ROI</dt><dd>12%</dd></div>']]), ['b.html']);
  assert.deepEqual(offenders([['c.html', '<p>Expected return on investment</p>']]), ['c.html']);
});
