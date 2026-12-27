import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import governance_ops_check as G  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"
NOW = 2_000_000_000


def test_must_fail_REQ_1094_1095_1096_1099_slots_ready_queue_and_waiting_builders():
    s = {"live": 13, "target": 14, "ready": ["a"] * 13, "ready_min": 14, "fill_deadline": 5, "waiting": [{"id": "b1", "since": NOW - 301}, {"id": "b2", "since": NOW - 301, "run_id": "7", "closed": True}, {"id": "b3", "since": NOW - 10}]}
    got = G.slot_lines(s, NOW)
    assert got == ["REQ-1094 REQ-1099 13/14 slots filled, start 1 and the fill deadline passed", "REQ-1096 ready queue 13 of 14", "REQ-1095 b1: waiting 301s without its run id handed over and closed"]
    assert G.slot_lines({"live": 14, "target": 14, "ready": ["a"] * 14, "ready_min": 14}, NOW) == []


def test_must_fail_REQ_1097_eta_missing_late_or_unexplained():
    assert G.eta_lines({"due": 10, "sent_at": None}, 20) == ["REQ-1097 no committed RC ETA sent"]
    assert G.eta_lines({"due": 10, "sent_at": None}, 5) == []
    assert G.eta_lines({"due": 10, "sent_at": 30, "at": 1}, 40) == ["REQ-1097 RC ETA sent 20s after its deadline"]
    assert G.eta_lines({"due": 10, "sent_at": 5, "unknown": True}, 40) == ["REQ-1097 ETA is neither a time nor unknown with its missing input"]
    assert G.eta_lines({"due": 10, "sent_at": 5, "unknown": True, "missing_input": "walk"}, 40) == []


def test_must_fail_REQ_1098_stallcheck_flags_silent_live_sessions_not_handed_over():
    ss = [{"name": "a", "state": "live", "last_output": 0}, {"name": "b", "state": "live", "last_output": 0, "handed_over": True}, {"name": "c", "state": "live", "last_output": 1900}]
    assert G.stall_lines(ss, 2000) == ["REQ-1098 a: silent 2000s, run not handed over"]


def test_must_fail_REQ_1100_not_found_with_the_wizard_open_is_an_artefact_not_a_defect():
    got = G.walk_lines([{"id": "A", "status": "NOT-FOUND", "wizard_open": True}, {"id": "B", "status": "NOT-FOUND"}, {"id": "C", "status": "PASS", "wizard_open": True}])
    assert got == ["REQ-1100 A: NOT-FOUND with the wizard open is a walk artefact, rerun it closed", "REQ-1100 B: NOT-FOUND is a product defect"]


def test_must_fail_REQ_1101_done_reports_carry_a_sha_and_a_ci_run():
    got = G.report_lines([{"id": "x", "state": "DONE", "sha": "abc"}, {"id": "y", "state": "DONE", "sha": "abc", "ci": "9"}, {"id": "z", "state": "MEASURED"}])
    assert got == ["REQ-1101 x: DONE report without ci"]


def test_must_fail_the_gate_entry_runs_all_five_checks_and_breaks_when_unwired(monkeypatch):
    found = C.gates(FIXTURE, now=NOW)["governance_ops_check"]
    assert {l.split()[0] + " " + l.split()[1] for l in found if l.startswith("REQ-1094")} == {"REQ-1094 REQ-1099"}
    for r in ("REQ-1095", "REQ-1096", "REQ-1097", "REQ-1098", "REQ-1100", "REQ-1101"):
        assert any(l.startswith(r) for l in found), r
    monkeypatch.setattr(C.governance_ops_check, "violations", lambda s, now: [])
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 1
