import pathlib
import subprocess
import sys

SCRIPT = pathlib.Path(__file__).resolve().parent.parent.parent / "scripts" / "relay_rows_check.py"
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


ROWS = {
    "REQ-1345": "walk800e WAITING relay: watch reruns, re-dispatch on end",
    "REQ-1358": "walkexport404d WAITING report: watch Discover #2, continue R03_export and cleanup",
    "REQ-1359": "walk070h partial report: continue REQ-070 R04 laptop and cleanup",
    "REQ-1360": "fixdocsinfo806 DONE report: run full CI on 9f417fe33 and compare w86Pdf600/w63Scale600",
    "REQ-1361": "fixw05links WAITING report: continue W05 repro, fix and W03-W09 walk",
    "REQ-1362": "fixdevgreen1 DONE report: submit full CI on serverless for fix/c90_devgreen1",
    "REQ-1363": "walkgenapp4 WAITING report: find build run and generated App, walk R02",
    "REQ-1365": "walk593refusal DONE report: R01 refusal PASS both viewports on fix build 4129d7a2a",
    "REQ-1367": "walk189n WAITING <id>: R01 PASS, R02 partial; finish R02, R03 review both viewports",
}


def row(rid, state, live):
    return f"| {rid} | 2026-12-16 | {ROWS[rid]} | {state} | In Progress | State as recorded | {live} |\n"


def test_each_open_relay_row_without_a_run_id_is_flagged(tmp_path):
    for rid in ROWS:
        out = run(tmp_path, [row(rid, "OPEN", "CI <id> the scratch workspace")])
        assert out.returncode == 1 and out.stdout.startswith(rid + ":"), (rid, out.stdout)


def test_each_relay_row_with_a_run_id_or_closed_is_kept(tmp_path):
    for rid in ROWS:
        assert run(tmp_path, [row(rid, "OPEN", "walk189o gated on walk189n_start")]).returncode == 0, rid
        assert run(tmp_path, [row(rid, "OUT", "CI <id> the scratch workspace")]).returncode == 0, rid


def test_placeholder_only_in_the_ask_with_a_concrete_live_check_is_kept(tmp_path):
    r = run(tmp_path, ['| REQ-9010 | d | fix report: "DONE head <id>" | BUILDING | L | e | walk9010 dispatched 00:03Z | r | | issue | Medium |\n'])
    assert r.returncode == 0 and r.stdout == ""


def test_req1246_open_governor_handoff_row_without_concrete_check_is_flagged(tmp_path):
    r = run(tmp_path, [
        "| REQ-1246 | d | Governor 07 RECEIVED handoff (governance message, not an Inspire build ask) | OPEN | L | e | Done (GO sent) | r | | issue | Very Low |\n",
        "| REQ-1246 | d | Governor 07 RECEIVED handoff (governance message, not an Inspire build ask) | OUT | L | e | Done (GO sent) | r | | issue | Very Low |\n",
    ])
    assert r.returncode == 1 and r.stdout.count("REQ-1246") == 1
