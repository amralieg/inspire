// REQ-594i: the display cap must stay gone. The check below runs against a planted stub (cap present, caught) and the real module (no cap, kept).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STUB = `export const VALUE_DISPLAY_CAP = 20e6;
export function valueChips(entries) {
  const sum = entries.reduce((s, e) => s + Number(e.amount), 0);
  const capped = sum > VALUE_DISPLAY_CAP;
  return { shown: [{ amount: Math.min(sum, VALUE_DISPLAY_CAP), text: capped ? '$20M+' : '$' + sum }], more: 0 };
}
`;

// Returns the list of cap violations found in a valueLedger-shaped module.
function capViolations(mod) {
  const found = [];
  if (mod.VALUE_DISPLAY_CAP !== undefined) found.push('cap constant exported');
  const text = mod.valueChips([{ kind: 'money', unit: 'USD', amount: 45e6 }]).shown[0].text;
  if (!/45/.test(text) || /\+$/.test(text)) found.push(`45M shown as ${text}`);
  return found;
}

test('REQ-594i must-fail: a planted module that caps the sum at 20M is caught', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req594i-'));
  const file = path.join(dir, 'valueLedgerStub.mjs');
  fs.writeFileSync(file, STUB);
  const stub = await import(pathToFileURL(file).href);
  fs.rmSync(dir, { recursive: true, force: true });
  const found = capViolations(stub);
  assert.equal(found.length, 2, found.join('; '));
});

test('REQ-594i must-keep: the real valueLedger shows the real 45M sum with no cap', async () => {
  const real = await import('../src/lib/valueLedger.js');
  assert.deepEqual(capViolations(real), []);
});
