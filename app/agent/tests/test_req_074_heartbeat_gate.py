import importlib.util
import pathlib

def load(name):
    p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / (name + ".py")
    s = importlib.util.spec_from_file_location(name, p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


g = load("heartbeat_gate")

FULL = "| features done 3/10 | bugs fixed 4/12 | ETA 18:00Z |"


def test_req_074_heartbeat_needs_features_bugs_and_eta():
    assert g.missing_fields(FULL) == []
    assert g.missing_fields("| features done 3/10 |") == ["bugs", "eta"]


def test_req_074_gap_over_fifteen_minutes_is_flagged():
    ok = ["2026-12-14T10:00:00Z", "2026-12-14T10:15:00Z", "2026-12-14T10:30:00Z"]
    assert g.late_gaps(ok) == []
    assert len(g.late_gaps(ok + ["2026-12-14T11:00:00Z"])) == 1
