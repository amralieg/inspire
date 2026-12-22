// REQ-581 (Discover redesign, App side): U2 a skipped step shows skipped (neutral), U3 provisional cards come only from eligible/selected
// candidates and stop on failure, U4 pending artifacts show "pending, produced at Implement" and clear when made.
// One guard per unit runs on the real module (must-keep) and on a planted source mutation of that module (must-fail, shown caught).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lib');
let seq = 0;
// Import src/lib/<file> with `from` replaced by `to` (must match once), from a temp copy beside it so relative imports resolve.
async function load(file, mutation) {
  if (!mutation) return import(pathToFileURL(path.join(LIB, file)).href);
  const src = fs.readFileSync(path.join(LIB, file), 'utf8');
  assert.equal(src.split(mutation[0]).length - 1, 1, `mutation anchor not unique in ${file}: ${mutation[0]}`);
  const tmp = path.join(LIB, `__mut581_${process.pid}_${++seq}_${file}`);
  fs.writeFileSync(tmp, src.replace(mutation[0], mutation[1]));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}

const row = (stage_name, status, i) => ({ step_id: String(i), stage_name, step_name: `${stage_name} step`, status, last_updated: `2026-11-23T10:0${i}:00Z` });
async function guardU2(m) {
  const states = (o) => Object.fromEntries(m.runPhasesOf([row('Setup', 'ended_success', 1), row('Business Understanding', 'skipped', 2)], o).map((p) => [p.key, p.state]));
  assert.equal(states({}).context, 'skipped', 'live: skipped step');
  assert.equal(states({ ended: true }).context, 'skipped', 'ended: skipped step');
  assert.equal(states({}).setup, 'done', 'a finished step stays done');
}
const CANDS = [
  { candidate_id: 'a', name: 'A', state: 'eligible', provisional_rank: 2 },
  { candidate_id: 'b', name: 'B', state: 'selected', provisional_rank: 1 },
  { candidate_id: 'c', name: 'C', state: 'merged', provisional_rank: 3 },
  { candidate_id: 'd', name: 'D', state: 'run_failed', provisional_rank: 4 },
];
const RUNNING = [{ stage_name: 'Use Cases 1', status: 'running' }];
async function guardU3(m) {
  assert.deepEqual(m.provisionalCardsOf(CANDS, []).map((c) => c.candidate_id), ['b', 'a'], 'only eligible and selected, in rank order');
  assert.deepEqual(m.provisionalCardsOf(CANDS, [{ name: 'B' }]).map((c) => c.candidate_id), ['a'], 'a card goes once its final use case arrived');
  assert.equal(m.candidatesWanted(RUNNING), true, 'candidates are read while a use case stage runs');
  assert.equal(m.candidatesWanted(RUNNING, { runFailed: true }), false, 'a failed run reads no candidates');
  assert.equal(m.candidatesWanted([...RUNNING, { stage_name: 'X', status: 'ended_error' }]), false, 'an error step stops the reads');
  assert.equal(m.candidatesDropped([], { runFailed: true }), true, 'a failed run drops the cards');
}
async function guardU4(m) {
  const pending = [{ kind: 'docs', use_case_id: '7' }, { kind: 'notebook' }, { kind: 'docs', use_case_id: '9' }];
  assert.equal(m.PENDING_TEXT, 'pending, produced at Implement');
  assert.deepEqual(m.pendingKindsFor(pending, '7'), ['docs', 'notebook']);
  assert.deepEqual(m.pendingKindsFor(pending, '7', { docs: true }), ['notebook'], 'a kind already made is not pending');
}

const MUT = {
  U2: ['runPhases.js', ["skipped: 'skipped',\n};", "skipped: 'done',\n};"], guardU2],
  U3a: ['candidates.js', ['if (runFailed) return false;', ''], guardU3],
  U3b: ['candidates.js', ["(c.state === 'eligible' || c.state === 'selected')", "(c.state !== 'merged')"], guardU3],
  U4: ['candidates.js', ['kinds.includes(entry.kind) || made?.[entry.kind]', 'kinds.includes(entry.kind)'], guardU4],
};
for (const [name, [file, , guard]] of Object.entries(MUT)) {
  test(`REQ-581 ${name} must-keep: the real ${file} passes the guard`, async () => guard(await load(file)));
}
for (const [name, [file, mutation, guard]] of Object.entries(MUT)) {
  test(`REQ-581 ${name} must-fail: a planted mutation of ${file} is caught`, async () => {
    const m = await load(file, mutation);
    await assert.rejects(() => guard(m), assert.AssertionError);
  });
}
