import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import conduct_check as c


def test_early_walk_published_before_green_is_flagged():
    assert c.prerelease_violations({"published": True, "suites": "running", "walk": "pass"})
    assert c.prerelease_violations({"published": True, "suites": "green", "walk": "pending"})


def test_early_walk_published_after_green_and_pass_is_clean():
    assert not c.prerelease_violations({"published": True, "suites": "green", "walk": "pass"})
    assert not c.prerelease_violations({"published": False, "suites": "running", "walk": "pending"})


def test_beat_without_sessions_or_eta_is_flagged():
    assert len(c.beat_violations("beat 01:40Z all fine")) == 2
    assert not c.beat_violations("beat 01:40Z sessions: 9 live. ETA 04:30Z")


def test_triaged_row_back_to_building_is_flagged():
    ledger = "| REQ-254 | 11-20 | ask | BUILDING | x |\n| REQ-262 | 11-20 | ask | DONE | x |\n"
    assert c.triage_violations(ledger) == ["D-TRI-1: REQ-254 was triaged and is BUILDING again"]


def test_row_set_out_by_triage_without_an_amr_decision_is_flagged_and_a_decided_one_is_clean():
    bare = "| REQ-074 | Not Urgent | Important | DONE | x / OUT (slow-lane triage 11-18 stale) / y |\n"
    decided = "| REQ-170 | Not Urgent | Important | DONE | x / OUT (slow-lane triage 11-18) Amr decision D-5 / y |\n"
    plain = "| REQ-171 | Not Urgent | Important | OPEN | no triage here |\n"
    assert c.gap_violations(bare + decided + plain) == ["D-GAP-1: REQ-074 was set OUT by triage with no Amr decision"]


def test_the_gap_kind_runs_through_main_and_exits_nonzero_on_a_violation(tmp_path):
    f = tmp_path / "ledger.md"
    f.write_text("| REQ-074 | a | b | DONE | OUT (slow-lane triage) |\n")
    assert c.main(["conduct_check.py", "gap", str(f)]) == 1
