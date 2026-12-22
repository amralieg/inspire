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
