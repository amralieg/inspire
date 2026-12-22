import subprocess
import sys
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "walk_requeue_check.py"


def run(tmp_path, text):
    p = tmp_path / "w.md"
    p.write_text(text)
    return subprocess.run([sys.executable, str(SCRIPT), str(p)], capture_output=True, text=True)


def test_requeued_and_passing_lines_are_clean(tmp_path):
    r = run(tmp_path, "REQ-1 BLOCKED needs a scratch workspace; re-queued\nREQ-2 PASS both viewports\nREQ-3 FAIL superseded by REQ-9\n")
    assert r.returncode == 0, r.stdout


def test_blocked_or_fail_without_requeue_is_flagged(tmp_path):
    r = run(tmp_path, "REQ-1202 BLOCKED walk527 needs the scratch workspace\nREQ-1208 FAIL #/run 403 on a remembered run\nREQ-5 PASS\n")
    assert r.returncode == 1
    assert "REQ-1202 BLOCKED" in r.stdout and "REQ-1208 FAIL" in r.stdout and "REQ-5" not in r.stdout
