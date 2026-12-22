import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "ci_proof_gate.py")
LEDGER = ("| REQ-1 | Urgent | Important | DONE |  | CI run green on dev |\n"
          "| REQ-2 | Urgent | Important | DONE |  | walked live on the installed build, CI green |\n"
          "| REQ-3 | Urgent | Important | OPEN |  | CI pending |\n")


def run(tmp_path, conclusions):
    runs = tmp_path / "runs.json"
    ledger = tmp_path / "ledger.md"
    runs.write_text(json.dumps([{"conclusion": c} for c in conclusions]))
    ledger.write_text(LEDGER)
    return subprocess.run([sys.executable, SCRIPT, "--runs", str(runs), "--ledger", str(ledger)], capture_output=True, text=True)


def test_a_ci_only_close_is_flagged_when_dev_has_no_green_run(tmp_path):
    out = run(tmp_path, ["failure"] * 200)
    assert out.returncode == 1
    assert "VIOLATION REQ-1 " in out.stdout
    assert "REQ-2" not in out.stdout and "REQ-3" not in out.stdout


def test_nothing_is_flagged_when_dev_has_a_green_run(tmp_path):
    out = run(tmp_path, ["failure"] * 199 + ["success"])
    assert out.returncode == 0 and out.stdout == ""
