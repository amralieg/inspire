import pathlib
import subprocess
import sys

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "relay_rows_check.py"
HEAD = "| REQ | Asked | Ask | State | Lane | Evidence | Live | Release | Walk | Kind | Severity |\n"


def run(tmp_path, rows):
    p = tmp_path / "ledger.md"
    p.write_text(HEAD + "".join(rows), encoding="utf-8")
    return subprocess.run([sys.executable, str(SCRIPT), str(p)], capture_output=True, text=True)


def test_placeholder_live_check_is_flagged(tmp_path):
    r = run(tmp_path, ["| REQ-9001 | d | run CI: x DONE report | BUILDING | L | e | CI <id> the scratch workspace | r | | issue | Medium |\n"])
    assert r.returncode == 1 and "REQ-9001" in r.stdout


def test_empty_live_check_is_flagged(tmp_path):
    r = run(tmp_path, ["| REQ-9002 | d | walk x WAITING report | OPEN | L | e |  | r | | issue | Medium |\n"])
    assert r.returncode == 1 and "REQ-9002" in r.stdout


def test_concrete_dispatch_and_closed_rows_pass(tmp_path):
    r = run(tmp_path, [
        "| REQ-9003 | d | walk x partial report | BUILDING | L | e | walk070i dispatched 00:03Z | r | | issue | Medium |\n",
        "| REQ-9004 | d | run CI: x DONE report | DONE | L | e | CI <id> | r | | issue | Medium |\n",
    ])
    assert r.returncode == 0 and r.stdout == ""
