import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const LIB = new URL('../src/lib/', import.meta.url).pathname;
const STALE = '7K-18.7K a year (currency not known), if weekly revenue rises 3-8%';
async function line(mutate) {
  const dir = mkdtempSync(path.join(LIB, '..', '.r116j13-'));
  cpSync(LIB, dir, { recursive: true });
  const f = path.join(dir, 'v130UseCase.js');
  writeFileSync(f, mutate(readFileSync(f, 'utf8')));
  try {
    const m = await import(`${f}?${Math.random()}`);
    return m.valueEstimateOf({ value_estimate_text: STALE, 'Value Estimate': JSON.stringify({ status: 'measured', currency: null, text: STALE }) }).text;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('REQ-116 must-keep: a copy of the real module never shows "currency not known" and names the next step', async () => {
  const text = await line((s) => s);
  assert.doesNotMatch(text, /currency not known/);
  assert.match(text, /run Discover again to convert it to the reporting currency/);
});
test('REQ-116 must-fail: a copy that stores the phrase unreplaced is caught', async () => {
  const from = 'stored.split(UNKNOWN_CURRENCY_STORED).join(UNRECORDED_CURRENCY_ACTION)';
  const text = await line((s) => { assert.ok(s.includes(from)); return s.replace(from, 'stored'); });
  assert.match(text, /currency not known/);
});
