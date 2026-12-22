import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const libDir = path.resolve(import.meta.dirname, '../src/lib');
const realSrc = fs.readFileSync(path.join(libDir, 'valueLedger.js'), 'utf8');
const entries = [{ kind: 'money', unit: 'USD', amount: 30e6 }, { kind: 'money', unit: 'USD', amount: 15e6 }];

async function load(src) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r594i-'));
  const file = path.join(dir, 'valueLedger.mjs');
  fs.writeFileSync(file, src.replace("'./targetKpi.js'", JSON.stringify(pathToFileURL(path.join(libDir, 'targetKpi.js')).href)));
  return import(pathToFileURL(file).href);
}

const showsRealSum = (mod) => {
  const text = mod.valueChips(entries).shown[0].text;
  return text === '$45M' && !/\+$/.test(text);
};

test('REQ-594i must-keep: the real valueLedger shows the real $45M sum', async () => {
  assert.ok(showsRealSum(await load(realSrc)));
});

test('REQ-594i must-fail: a planted 20M display cap is caught', async () => {
  const planted = realSrc.replace('amount: (sums.get(key)?.amount ?? 0) + amount }', 'amount: Math.min(20e6, (sums.get(key)?.amount ?? 0) + amount) }');
  assert.notEqual(planted, realSrc);
  assert.equal(showsRealSum(await load(planted)), false);
});
