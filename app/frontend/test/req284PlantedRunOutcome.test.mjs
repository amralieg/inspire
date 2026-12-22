// REQ-284: a failed analysis step never reads "Not written". Planted must-fail: a temp copy of the real runOutcome.js whose document-word
// guard is broken must be caught by the same check; the real module must pass it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FRONT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(FRONT, 'src/lib');
const RESULTS = { run_status: 'warning', failed_steps: [{ step: 'Strategy Alignment', language: '', error: 'placeholder KPIs kept' }] };
const readsAsNotWritten = (mod) => mod.missingDocumentsOf(RESULTS).join(' ').includes('Not written');

test('REQ-284 must-keep: the real module lists the failed analysis step as unfinished, not as a missing document', async () => {
  const real = await import(pathToFileURL(path.join(LIB, 'runOutcome.js')).href);
  assert.equal(readsAsNotWritten(real), false);
  assert.deepEqual(real.unfinishedStepsOf(RESULTS), ['Strategy Alignment did not finish: placeholder KPIs kept']);
});

test('REQ-284 must-fail: a planted copy where every step counts as a document is caught', async () => {
  const dir = fs.mkdtempSync(path.join(FRONT, '..', '.req284-planted-')); // sibling of frontend/ so ../../../backend imports resolve; removed in finally
  try {
    fs.cpSync(path.join(FRONT, 'src'), path.join(dir, 'src'), { recursive: true });
    const src = fs.readFileSync(path.join(dir, 'src/lib/runOutcome.js'), 'utf8');
    const broken = src.replace('if (!step || !DOCUMENT_WORDS[step]) continue;', "if (!step) continue; DOCUMENT_WORDS[step] ||= step;");
    assert.notEqual(broken, src);
    fs.writeFileSync(path.join(dir, 'src/lib/runOutcome.js'), broken);
    const planted = await import(pathToFileURL(path.join(dir, 'src/lib/runOutcome.js')).href);
    assert.equal(readsAsNotWritten(planted), true, 'the check must catch the planted regression');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
