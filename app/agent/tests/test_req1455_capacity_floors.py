import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"


def test_must_fail_REQ_1455_to_1465_capacity_floors_fire_through_gates():
    lines = C.gates(FIXTURE, now=2_000_000_000)["capacity_floors"]
    for tag in ("REQ-1456 profile my-uae has 2", "REQ-1455 REQ-1458 REQ-1459 1 builders live, 28 wanted", "REQ-1461 delivered_1h 1", "REQ-1462 19 open", "REQ-1465 coordinator C99 runs on mac", "REQ-1463 resume missing cron_recreated"):
        assert any(l.startswith(tag) for l in lines), tag


def test_must_keep_REQ_1455_to_1465_compliant_state_passes():
    ok = {"profiles": [{"name": "p", "active_ci": 4}], "open_feature_rows": 1, "open_high_issues": 1, "builders": [{"state": "running"}, {"state": "running"}], "delivered_1h": 4, "beat_posted": True,
          "coordinators": [{"name": "C1", "host": "arclet-x"}], "resume": {k: True for k in ("handoff_check_ok", "cron_recreated", "queued_redispatched", "answered_first")}}
    assert C.capacity_floors(ok) == [] and C.capacity_floors({}) == []
