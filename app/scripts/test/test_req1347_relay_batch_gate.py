import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "relay_batch_gate.py")


def run(tmp_path, text):
    f = tmp_path / "report.txt"
    f.write_text(text)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f)], capture_output=True, text=True)


def test_a_violating_relay_is_flagged_and_a_complete_one_is_kept(tmp_path):
    out = run(tmp_path, "walk593i DONE verdict: pass close: record\nfixmerge9 BLOCKED\nwalkstart3 WAITING verdict: wait close: poll\n")
    assert out.returncode == 1
    assert "VIOLATION fixmerge9 " in out.stdout
    assert "walk593i" not in out.stdout


def test_a_complete_relay_passes(tmp_path):
    out = run(tmp_path, "walk593i DONE verdict: pass close: record\nfixmerge9 BLOCKED verdict: stuck close: replace\nwalkstart3 WAITING verdict: wait close: poll\n")
    assert out.returncode == 0 and out.stdout == ""
