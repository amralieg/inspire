import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C
import governor_check as G

FIXTURE = SCRIPTS / "test" / "conduct_fixture"


def test_req1068_fleet_below_12_or_off_row_kind_or_off_sonnet_flagged():
    ok = [{"id": f"b{i}", "kind": "feature", "model": "sonnet"} for i in range(12)]
    assert G.fleet({"builders": ok}) == []
    assert G.fleet({"builders": ok[:11]}) == ["only 11 live builders, need 12"]
    bad = ok[:11] + [{"id": "x", "kind": "issue", "severity": "Medium", "model": "opus"}]
    assert len(G.fleet({"builders": bad})) == 2


def test_req1080_builders_must_be_visible_children_of_the_parent_session():
    b = [{"id": "a", "kind": "feature", "model": "sonnet", "parent": "coord"}, {"id": "c", "kind": "feature", "model": "sonnet"}]
    assert G.fleet({"builders": b, "need": 2, "parent": "coord"}) == ["c is not a visible child of session coord"]
    assert G.fleet({"builders": b[:1], "need": 1, "parent": "coord"}) == []


def test_req1067_spend_rate_over_the_share_or_under_the_floor_flagged():
    assert G.spend_rate({"usd": 250, "hours": 10}) == []
    assert G.spend_rate({"usd": 300, "hours": 10}) == ["spend $30/h is over the $26/h share"]
    assert G.spend_rate({"usd": 100, "hours": 10}) == ["spend $10/h is under the $21/h floor"]


def test_req1069_open_rows_past_deadline_or_unknown_eta_flagged():
    rows = [{"id": "R1", "state": "OPEN"}, {"id": "R2", "state": "DONE"}]
    assert G.finish_by({"rows": rows, "eta": "2026-12-30", "now": "2026-12-20", "deadline": "2026-12-31"}) == []
    assert G.finish_by({"rows": rows, "eta": None, "now": "2027-01-01", "deadline": "2026-12-31"}) == ["ETA unknown with 1 open rows", "R1 open past 2026-12-31"]


def test_req1076_stale_beat_no_builders_and_fewer_than_two_closes_flagged():
    good = {"now": 100, "last_beat": 95, "beat_builders": ["b1"], "close_deadline": 120, "closes": []}
    assert G.beat_check(good) == []
    stale = dict(good, now=130, last_beat=46, beat_builders=[], closes=[{"sha": "a", "on_dev": True}])
    assert G.beat_check(stale) == ["beat 84 min stale", "beat names no builders", "1 of 2 closes with a SHA on dev"]


def test_req1070_live_builder_missing_from_the_sweep_flagged():
    assert G.sweep_coverage({"live": ["a", "b"], "swept": ["a", "b"]}) == []
    assert G.sweep_coverage({"live": ["a", "b"], "swept": ["a"]}) == ["b: live builder missing from the sweep"]


def test_must_fail_governor_rows_run_through_the_conduct_check_entry():
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert any(l.startswith("REQ-1068 ") for l in found["governor_check"])
    assert any(l.startswith("REQ-1069 ") for l in found["governor_check"])
    assert any(l.startswith("REQ-1067 ") for l in found["governor_check"])
    assert any("visible child" in l for l in found["governor_check"])
    assert any(l.startswith("REQ-1076 ") for l in found["governor_check"])
    assert any(l.startswith("REQ-1070 b2") for l in found["governor_check"])
