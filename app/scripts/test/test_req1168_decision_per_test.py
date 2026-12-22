import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from decision_per_test_guard import violations

REPORT = "DONE (partial) DECISION-NEEDED: hostedRun, req593a, c32Stab2\n"


def test_req1168_test_without_decision_is_flagged():
    assert len(violations(REPORT + "hostedRun APPROVE D-C80-R2\n")) == 2


def test_req1168_every_test_decided_passes():
    assert not violations(REPORT + "hostedRun APPROVE D-C80-R2\nc32Stab2 APPROVE D-C80-R1\nreq593a REFUSE D-C80-R3\n")


def test_req1168_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text(REPORT)
    assert subprocess.run([sys.executable, os.path.join(HERE, "decision_per_test_guard.py"), str(f)], capture_output=True).returncode == 1
