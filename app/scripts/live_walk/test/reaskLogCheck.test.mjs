import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reaskLogProblem } from '../reaskLogCheck.mjs';

const LEN = '[NAME-LENGTH] 3 names over 8 words: re-asked 3, renamed 3';
const JUNK = '[DATA-FILTER-LABEL] re-ask attempt 1 of 2 gave no usable name for 2 names; the answer of 80 characters is not a JSON list of Ref and Name naming a miss';
test('REQ-337: a run log with the "not a JSON list" warning fails; a clean re-ask log and a log with no re-ask line are told apart', () => {
  assert.match(reaskLogProblem(`${LEN}\n${JUNK}\n`), /not a JSON list/);
  assert.equal(reaskLogProblem(`${LEN}\n[DATA-FILTER-LABEL FIRED] 5 of 5 names carried the label\n`), '');
  assert.match(reaskLogProblem(''), /unproven/);
});
test('REQ-337: the command line form exits 1 on the warning and 0 on a clean log', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r337-'));
  const run = (text) => { const f = join(dir, 'log.txt'); writeFileSync(f, text); return spawnSync(process.execPath, [new URL('../reaskLogCheck.mjs', import.meta.url).pathname, f]).status; };
  assert.equal(run(`${LEN}\n${JUNK}\n`), 1);
  assert.equal(run(`${LEN}\n`), 0);
});
