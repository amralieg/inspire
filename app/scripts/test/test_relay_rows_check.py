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


def test_placeholder_in_ask_or_evidence_is_flagged(tmp_path):
    r = run(tmp_path, [
        '| REQ-9005 | d | fix report: "DONE head <id>" | BUILDING | L | e | merge after review | r | | issue | Medium |\n',
        '| REQ-9006 | d | walk report: "WAITING run" | OPEN | L | CI <id> | walk9006 next | r | | issue | Medium |\n',
    ])
    assert "REQ-9005" in r.stdout and "REQ-9006" in r.stdout


def test_placeholder_only_in_the_ask_with_a_concrete_live_check_is_kept(tmp_path):
    r = run(tmp_path, ['| REQ-9010 | d | fix report: "DONE head <id>" | BUILDING | L | e | walk9010 dispatched 00:03Z | r | | issue | Medium |\n'])
    assert r.returncode == 0 and r.stdout == ""


def test_already_done_without_live_pass_is_flagged(tmp_path):
    r = run(tmp_path, [
        '| REQ-9007 | d | fix report: "DONE (ALREADY-DONE) no live walk" | BUILDING | L | In Progress; 1f2ee2a63 | walk9007 | r | | issue | Medium |\n',
        '| REQ-9008 | d | fix report: "DONE (ALREADY-DONE)" | BUILDING | L | LIVE-PASS 1f2ee2a63 | walk9008 | r | | issue | Medium |\n',
    ])
    assert "REQ-9007" in r.stdout and "REQ-9008" not in r.stdout


def test_expired_hold_left_open_is_flagged(tmp_path):
    r = run(tmp_path, ['| REQ-9009 | d | Governor 06 00:53Z: "SPEND GUARD" | BUILDING | L | e | holds until 01:00Z check | r | | issue | Medium |\n'])
    assert "REQ-9009" in r.stdout


def test_req1246_open_governor_handoff_row_without_concrete_check_is_flagged(tmp_path):
    r = run(tmp_path, [
        "| REQ-1246 | d | Governor 07 RECEIVED handoff (governance message, not an Inspire build ask) | OPEN | L | e | Done (GO sent) | r | | issue | Very Low |\n",
        "| REQ-1246 | d | Governor 07 RECEIVED handoff (governance message, not an Inspire build ask) | OUT | L | e | Done (GO sent) | r | | issue | Very Low |\n",
    ])
    assert r.returncode == 1 and r.stdout.count("REQ-1246") == 1
