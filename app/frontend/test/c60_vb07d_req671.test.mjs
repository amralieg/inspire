// c60 vb07d REQ-671 (Amr: "find the word dedup in all our chat, and trace where did you miss, and why ... track this requirments, where did it lost, is it in your quere"):
// the ledger row says the fix is that an AMBER/RED walk on an explicit Amr ask must carry a lane owner and a re-queue brief, so it cannot be lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const py = (code) => {
  const r = spawnSync('python3', ['-I', '-c', `import importlib.util,sys\ns=importlib.util.spec_from_file_location('lp',${JSON.stringify(path.join(app, 'scripts', 'ledger_publish.py'))})\nlp=importlib.util.module_from_spec(s);s.loader.exec_module(lp)\n${code}`], { encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
const row = (scope, evidence, lane) => `| REQ-9 | 2026-12-02 | (Amr verbatim) "do the thing" | OPEN | ${lane} | ${evidence} | check | ${scope} |`;

test('REQ-671: the published ledger keeps the ask and the walk gate flags an RC2 Amr ask walked AMBER with no owner or no re-queue brief', () => {
  const ledger = fs.readFileSync(path.join(app, 'docs', 'requirements', 'ledger.md'), 'utf8');
  assert.match(ledger, /^\| REQ-671 .*Amr verbatim/m, 'REQ-671 is tracked in the published ledger');
  const out = JSON.parse(py(`import json\nprint(json.dumps([len(lp.walk_gate_failures(${JSON.stringify(row('RC2', 'Walk AMBER w1 2026-12-02', ''))})), len(lp.walk_gate_failures(${JSON.stringify(row('RC2', 'Walk AMBER w1 2026-12-02', 'lane-x'))})), len(lp.walk_gate_failures(${JSON.stringify(row('RC2', 'Walk AMBER w1 2026-12-02; Re-queue: W49.md', 'lane-x'))}))]))`));
  assert.deepEqual(out, [1, 1, 0]);
});

// The row's own failing case: REQ-604 and REQ-600 were Amr asks walked AMBER and left OPEN with no re-queue while the row said "not in RC2 scope".
// The gate skips every row whose release cell is not RC2 (scripts/ledger_publish.py:199-200), so such an ask is still lost.
test('REQ-671: an Amr ask walked AMBER with no owner and no re-queue brief is flagged even when its release cell says "not in RC2 scope"', { todo: 'FINDING REQ-671: app/scripts/ledger_publish.py:199-200 skips rows outside RC2, so an AMBER Amr ask outside RC2 is never re-queued' }, () => {
  const n = Number(py(`print(len(lp.walk_gate_failures(${JSON.stringify(row('not in RC2 scope', 'Walk AMBER w1 2026-12-02', ''))})))`));
  assert.equal(n, 1, 'REQ-671: an AMBER walk on an Amr ask with no owner and no Re-queue is not flagged outside RC2');
});
