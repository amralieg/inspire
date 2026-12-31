import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { askRunCheck } from '../src/lib/runCheckAsk.js';

test('REQ-1285: askRunCheck hands raise to apiFetch so a 403 with grants can open Permission Required', async () => {
  const seen = [];
  const apiFetch = async (path, opts) => { seen.push(opts.raise); return { ok: true }; };
  await askRunCheck(apiFetch, '{}', { raise: true });
  await askRunCheck(apiFetch, '{}');
  assert.deepEqual(seen, [true, false]);
});

test('REQ-1285: the wizard run check asks with raise true', () => {
  const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /askRunCheck\(apiFetch, body, \{ raise: true,/);
});
