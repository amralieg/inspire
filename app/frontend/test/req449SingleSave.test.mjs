import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { singleFlight } from '../src/lib/singleFlight.js';

test('REQ-449: a second Save while one is in flight sends nothing more', async () => {
  let sent = 0;
  let release;
  const gate = new Promise((r) => { release = r; });
  const save = singleFlight(async () => { sent += 1; await gate; return 'ok'; });
  const a = save();
  const b = save();
  release();
  assert.deepEqual(await Promise.all([a, b]), ['ok', 'ok']);
  assert.equal(sent, 1);
  await save();
  assert.equal(sent, 2);
});

test('REQ-449: the value dialog Save goes through the single-flight guard', () => {
  const src = readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('saveFlight.current(() => saveOnce(final, accepted))'));
});
