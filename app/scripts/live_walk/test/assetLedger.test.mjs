import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordAsset } from '../assetLedger.mjs';

test('REQ-1534 recordAsset appends kind:id lines that walk_job.py tears down', () => {
  const ledger = join(mkdtempSync(join(tmpdir(), 'al-')), 'l.txt');
  recordAsset('job', '42', ledger); recordAsset('genie', 'sp1', ledger);
  assert.equal(readFileSync(ledger, 'utf8'), 'job:42\ngenie:sp1\n');
});
test('REQ-1534 recordAsset refuses unknown kinds and empty ids', () => {
  assert.throws(() => recordAsset('cluster', '1', '/dev/null'), /unknown kind/);
  assert.throws(() => recordAsset('job', '', '/dev/null'), /empty id/);
});
