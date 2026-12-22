import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// D-c20-03 (REQ-543): the tour is capped at 5 stops. The same check runs on the real module and on a planted temp copy with the cap broken.
const real = join(dirname(fileURLToPath(import.meta.url)), '../src/tour.js');
const six = ['decision', 'todo', 'kpis', 'value', 'saved', 'settings'].map((anchor) => ({ anchor, title: anchor }));
const capped = async (file) => (await import(pathToFileURL(file).href)).capStops(six, 5).length <= 5;

test('D-c20-03 must-keep: the real tour caps a 6-stop page at 5', async () => {
  assert.equal(await capped(real), true);
});

test('D-c20-03 must-fail: a temp copy whose capStops returns every stop is caught by the same check', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tourcap-'));
  const broken = join(dir, 'tour.js');
  writeFileSync(broken, readFileSync(real, 'utf8').replace('if (steps.length <= max) return steps;', 'return steps;'));
  assert.equal(await capped(broken), false);
});
