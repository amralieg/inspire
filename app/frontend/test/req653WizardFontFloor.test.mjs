import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const SRC = new URL('../src/components/', import.meta.url);
const wizardFiles = () => ['CalculateValueDialog.jsx', ...['value', 'valueWizard'].flatMap((d) => readdirSync(new URL(`${d}/`, SRC)).filter((f) => f.endsWith('.jsx')).map((f) => `${d}/${f}`))];
const SMALL = /text-(xs|caption|\[(?:[0-9]|1[0-3])px\])(?![\w-])/;
const smallTextIn = (files) => files.flatMap(([name, text]) => text.split('\n').flatMap((l, i) => (SMALL.test(l) ? [`${name}:${i + 1}`] : [])));

test('REQ-653: no value wizard file sets text below 14px', () => {
  const files = wizardFiles().map((f) => [f, readFileSync(new URL(f, SRC), 'utf8')]);
  assert.ok(files.length > 15);
  assert.deepEqual(smallTextIn(files), []);
});
test('REQ-653: the scan catches a planted small size', () => {
  assert.deepEqual(smallTextIn([['x.jsx', 'a\n<p className="mt-1 text-xs">']]), ['x.jsx:2']);
  assert.deepEqual(smallTextIn([['x.jsx', '<p className="text-sm text-base">']]), []);
});
