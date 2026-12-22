import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as real from '../src/lib/valueLabels.js';

const libDir = path.dirname(fileURLToPath(new URL('../src/lib/valueLabels.js', import.meta.url)));

async function planted() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req497-'));
  let src = fs.readFileSync(path.join(libDir, 'valueLabels.js'), 'utf8');
  src = src.replace(/from '\.\/([^']+)'/g, (_, f) => `from '${pathToFileURL(path.join(libDir, f)).href}'`);
  src = src.replace(/from '(\.\.\/\.\.\/\.\.\/backend\/[^']+)'/, (_, f) => `from '${pathToFileURL(path.resolve(libDir, f)).href}'`);
  src = src.replace("calculated: 'Reviewed calculation'", "calculated: 'Calculated'");
  const file = path.join(dir, 'valueLabels.js');
  fs.writeFileSync(file, src);
  return import(pathToFileURL(file).href);
}

const check = (m) => {
  assert.equal(m.statusLabel(false), 'Provisional estimate');
  assert.equal(m.statusLabel(true), 'Reviewed calculation');
  assert.equal(m.statusCounts(3, 2), '3 reviewed calculations · 2 provisional estimates');
};

test('REQ-497 must-keep: the real labels read Provisional estimate and Reviewed calculation', () => check(real));

test('REQ-497 must-fail: a copy with the accepted label renamed is caught', async () => {
  const m = await planted();
  assert.throws(() => check(m));
});
