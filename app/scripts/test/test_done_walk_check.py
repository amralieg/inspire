import subprocess
import sys
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "done_walk_check.py"


def row(req, state, ev):
    return f"| {req} | a | b | {state} |  | {ev} |  | RC2 |  | feature | - |\n"


def run(tmp_path, text, base=None):
    p = tmp_path / "l.md"
    p.write_text(text)
    cmd = [sys.executable, str(SCRIPT), str(p)]
    if base is not None:
        b = tmp_path / "b.md"
        b.write_text(base)
        cmd += ["--base", str(b)]
    return subprocess.run(cmd, capture_output=True, text=True)


def test_done_with_walk_evidence_is_clean(tmp_path):
    r = run(tmp_path, row("REQ-1", "DONE", "LIVE-PASS abc (rc.3)") + row("REQ-2", "OPEN", "none"))
    assert r.returncode == 0, r.stdout


def test_done_without_walk_is_flagged(tmp_path):
    r = run(tmp_path, row("REQ-1", "DONE", "tests green") + row("REQ-2", "DEV", "x"))
    assert r.returncode == 1
    assert "REQ-1" in r.stdout and "REQ-2" not in r.stdout


def test_generated_app_row_needs_browser_record(tmp_path):
    r = run(tmp_path, row("REQ-3", "DONE", "generated App LIVE-PASS abc") + row("REQ-4", "DONE", "generated App LIVE-PASS abc in browser"))
    assert r.returncode == 1
    assert "REQ-3" in r.stdout and "REQ-4" not in r.stdout


def test_base_exempts_unchanged_rows(tmp_path):
    old = row("REQ-1", "DONE", "tests green")
    r = run(tmp_path, old + row("REQ-5", "DONE", "tests green"), base=old)
    assert r.returncode == 1
    assert "REQ-5" in r.stdout and "REQ-1" not in r.stdout
