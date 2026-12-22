// REQ-1431: the "generate-genie 409 spec vN is still queued" seen ~55-60 s after a job submit is the walk's own second send of the start
// (the designed one-build-at-a-time guard), not a loop in the App. The judge must treat that repeat as running, and a first start answering 409 as a failure.
import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { judge as real } from '../walkstartsync6.mjs';

const first = { status: 202, ms: 900, follow: [{ status: 200 }] };
const queued = { status: 409, ms: 300, text: '{"error":"spec v1 is still queued; the notebook is written after the current run"}' };
async function planted() { // temp copy of the real module whose RUNNING pattern no longer knows the queued guard
  const dir = mkdtempSync(join(tmpdir(), 'req1431-'));
  for (const f of ['rowwalk.mjs']) copyFileSync(new URL(`../${f}`, import.meta.url), join(dir, f));
  const src = readFileSync(new URL('../walkstartsync6.mjs', import.meta.url), 'utf8').replace('|started|queued/i', '|started/i');
  assert.notEqual(src, readFileSync(new URL('../walkstartsync6.mjs', import.meta.url), 'utf8'), 'planted edit applied');
  writeFileSync(join(dir, 'walkstartsync6.mjs'), src);
  return (await import(pathToFileURL(join(dir, 'walkstartsync6.mjs')).href)).judge;
}
test('REQ-1431 must-keep: the repeat start answering 409 still queued passes; a first-start 409 and a repeat 500 fail', () => {
  assert.deepEqual(real([first, queued]).failures, []);
  assert.ok(real([queued, queued]).failures.length >= 1);
  assert.equal(real([first, { status: 500, ms: 5, text: 'boom' }]).failures.length, 1);
});
test('REQ-1431 must-fail: a judge that does not know the queued guard turns the repeat 409 into a failure', async () => {
  const bad = await planted();
  assert.ok(bad([first, queued]).failures.length >= 1);
});
