import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C
import relay_check as rc


def test_req1397_sweep_report_needs_time_closed_and_dispatched():
    assert rc.check("req1397", "C91 sweep 00:55Z: closed walkstart8") == ["missing the dispatched sessions"]
    assert rc.check("req1397", "C91 sweep 00:55Z: closed walkstart8, dispatched walk070k") == []


def test_req1399_waiting_report_needs_branch_sha_run_and_cleanup():
    assert len(rc.check("req1399", "C91 sweep 00:55Z\nfix1234wiz4 WAITING")) == 3
    assert rc.check("req1399", "C91 sweep 00:55Z\nfix1234wiz4 WAITING 12345 branch x @ 8c26f948e; D-33 cleanup") == []


def test_req1397_req1399_ordinary_beats_do_not_fire():
    for beat in ("builder sweep ran, 3 running; waiting on CI", "fix1234wiz4 WAITING on walk", "merged lane x\nREQ-1 WAITING"):
        assert rc.check("req1397", beat) == [] and rc.check("req1399", beat) == [], beat


def test_conduct_text_gates_runs_both_rules():
    bad = C.text_gates("", "C91 sweep 00:55Z: closed w1\nfix1234wiz4 WAITING", None, "2026-12-27")["relay_check"]
    assert any(v.startswith("req1397:") for v in bad) and any(v.startswith("req1399:") for v in bad)
