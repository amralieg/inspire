"""REQ-1558: the Monitor's overall percent never goes down while a run is open (a settled phase that opens a new step must not lower it)."""
import json
import pathlib
import shutil
import subprocess

import pytest

FRONTEND = pathlib.Path(__file__).resolve().parents[2] / "frontend"
SCRIPT = """
import { runPhasesOf, runPhasePercent, createPercentFloor } from %r;
const row = (id, stage, status) => ({ step_id: String(id), stage_name: stage, step_name: 's' + id, sub_step_name: 'x' + id, status, last_updated: '2026-12-20T23:%%02d:00Z'.replace('%%02d', String(10 + id)) });
const snaps = [
  [row(1, 'Setup', 'ended_success'), row(2, 'Business Understanding', 'ended_success'), row(3, 'Data Preparation', 'ended_success'),
   row(4, 'Use Cases Generation', 'ended_success'), row(5, 'Domain Mapping', 'ended_success'), row(6, 'Use Case Prioritization', 'ended_success')],
  [row(7, 'Use Case Prioritization', 'started')],
  [row(8, 'Use Case Prioritization', 'ended_success')],
];
let all = [];
const raw = [], held = [];
const floor = createPercentFloor();
for (const s of snaps) {
  all = all.concat(s);
  const pct = runPhasePercent(runPhasesOf(all));
  raw.push(pct); held.push(floor('s1', pct));
}
console.log(JSON.stringify({ raw, held }));
"""


@pytest.mark.skipif(shutil.which("node") is None, reason="node missing")
def test_overall_percent_never_decreases():
    script = SCRIPT % str(FRONTEND / "src" / "lib" / "runPhases.js")
    out = subprocess.run(["node", "--input-type=module", "-e", script], capture_output=True, text=True, cwd=str(FRONTEND), timeout=60)
    assert out.returncode == 0, out.stderr[-800:]
    seq = json.loads(out.stdout.strip().splitlines()[-1])
    assert any(b < a for a, b in zip(seq["raw"], seq["raw"][1:])), "the fixture must dip, else it proves nothing: %s" % seq["raw"]
    assert all(b >= a for a, b in zip(seq["held"], seq["held"][1:])), seq["held"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node missing")
def test_a_new_session_starts_from_zero():
    script = ("import { createPercentFloor } from %r; const f = createPercentFloor(); f('a', 80); console.log(f('b', 10));"
              % str(FRONTEND / "src" / "lib" / "runPhases.js"))
    out = subprocess.run(["node", "--input-type=module", "-e", script], capture_output=True, text=True, cwd=str(FRONTEND), timeout=60)
    assert out.returncode == 0, out.stderr[-800:]
    assert out.stdout.strip() == "10"
