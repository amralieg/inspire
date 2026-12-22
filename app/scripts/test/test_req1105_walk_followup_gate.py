import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "relay_report_check.py")


def run(tmp_path, text):
    f = tmp_path / "r.txt"
    f.write_text(text)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f)], capture_output=True, text=True)


def test_failed_walk_without_followup_is_flagged_through_the_premerge_relay_check(tmp_path):
    r = run(tmp_path, "walk506b install run 7 FAILED (installer task failed)\n")
    assert r.returncode == 1
    assert "VIOLATION walk_followup_gate line 1" in r.stdout and "FAILED" in r.stdout


def test_noeffect_success_without_reader_is_flagged(tmp_path):
    r = run(tmp_path, "walk616f noeffect runs SUCCESS\n")
    assert r.returncode == 1
    assert "VIOLATION walk_followup_gate line 1" in r.stdout and "noeffect SUCCESS" in r.stdout


def test_runs_with_named_followups_pass(tmp_path):
    r = run(tmp_path, "walk506b install run 7 FAILED -> walk506c diagnoses\nwalk616f noeffect runs SUCCESS -> walk616h reads\nwalk1 PASS\n")
    assert r.returncode == 0 and r.stdout == ""
