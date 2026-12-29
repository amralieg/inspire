import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import governance_ops_check as G  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"
NOW = 2_000_000_000


def test_must_fail_REQ_1096_ready_queue_below_the_minimum():
    assert G.ready_queue_lines({"ready": ["a"] * 13, "ready_min": 14}) == ["REQ-1096 ready queue 13 of 14"]
    assert G.ready_queue_lines({"ready": ["a"] * 14, "ready_min": 14}) == []


def test_must_fail_REQ_1097_eta_missing_late_or_unexplained():
    assert G.eta_lines({"due": 10, "sent_at": None}, 20) == ["REQ-1097 no committed RC ETA sent"]
    assert G.eta_lines({"due": 10, "sent_at": None}, 5) == []
    assert G.eta_lines({"due": 10, "sent_at": 30, "at": 1}, 40) == ["REQ-1097 RC ETA sent 20s after its deadline"]
    assert G.eta_lines({"due": 10, "sent_at": 5, "unknown": True}, 40) == ["REQ-1097 ETA is neither a time nor unknown with its missing input"]
    assert G.eta_lines({"due": 10, "sent_at": 5, "unknown": True, "missing_input": "walk"}, 40) == []


def test_must_fail_REQ_1100_not_found_with_the_wizard_open_is_an_artefact_not_a_defect():
    got = G.walk_lines([{"id": "A", "status": "NOT-FOUND", "wizard_open": True}, {"id": "B", "status": "NOT-FOUND"}, {"id": "C", "status": "PASS", "wizard_open": True}])
    assert got == ["REQ-1100 A: NOT-FOUND with the wizard open is a walk artefact, rerun it closed", "REQ-1100 B: NOT-FOUND is a product defect"]


def test_must_fail_REQ_1101_done_reports_carry_a_sha_and_a_ci_run():
    got = G.report_lines([{"id": "x", "state": "DONE", "sha": "abc"}, {"id": "y", "state": "DONE", "sha": "abc", "ci": "9"}, {"id": "z", "state": "MEASURED"}])
    assert got == ["REQ-1101 x: DONE report without ci"]


def test_must_fail_REQ_0822_a_commitment_past_its_time_needs_a_run_id_or_a_close():
    items = [{"id": "a", "due": 10}, {"id": "b", "due": 10, "run_id": "r1"}, {"id": "c", "due": 10, "closed": True}, {"id": "d", "due": 10, "walk_closed": True}, {"id": "e", "due": 30}]
    assert G.commitment_lines(items, 20) == ["REQ-0822 a: due 10, no live run id and not closed"]


def test_must_fail_the_gate_entry_runs_all_five_checks_and_breaks_when_unwired(monkeypatch):
    found = C.gates(FIXTURE, now=NOW)["governance_ops_check"]
    for r in ("REQ-0822", "REQ-1096", "REQ-1097", "REQ-1100", "REQ-1101"):
        assert any(l.startswith(r) for l in found), r
    monkeypatch.setattr(C.governance_ops_check, "violations", lambda s, now: [])
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 1


def test_req1096_ready_queue_lines_takes_the_caller_wording():
    assert G.ready_queue_lines({"ready": [1], "ready_min": 2}, "REQ-1238 {} of {} ready briefs") == ["REQ-1238 1 of 2 ready briefs"]


def test_must_fail_REQ_1605_idle_active_arclet_without_named_owner_runs_through_the_entry():
    s = {"arclets": [{"name": "w16", "state": "ACTIVE", "sessions": 0}]}
    assert any(l.startswith("REQ-1605 ") for l in C.state_gates(s, NOW)["coord_conduct_check"])
    s["arclets"][0].update(owner="coordinator", work_or_stopped=True)
    assert not any(l.startswith("REQ-1605 ") for l in C.state_gates(s, NOW)["coord_conduct_check"])


def test_must_fail_REQ_506_short_ready_queue_is_reported_once_through_the_entry():
    s = {"slots": {"ready": ["a"], "ready_min": 3}, "cap": 2, "backlog": 0, "refill_cron_min": 5, "builders": []}
    r = C.state_gates(s, NOW, fleet=True)
    assert len(r["coord_conduct_check"]) + len(r["governance_ops_check"]) == 1
    assert any("ready briefs" in l for l in r["coord_conduct_check"])
    assert any(l.startswith("REQ-1096 ") for l in C.state_gates({"slots": {"ready": [], "ready_min": 2}}, NOW)["governance_ops_check"])
