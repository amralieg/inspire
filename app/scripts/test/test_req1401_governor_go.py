import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import coord_conduct_check as K  # noqa: E402

NOW = 2_000_000_000


def test_req_1401_one_dev_merge_per_hour_is_owed_by_every_coordinator():
    owed = K.violations({"hour": {"elapsed": True, "dev_merges": 0, "serverless_runs": 2}})
    assert any("REQ-1192" in v and "no dev merge in the hour" in v for v in owed)
    assert not any("no dev merge in the hour" in v for v in K.violations({"hour": {"elapsed": True, "dev_merges": 1, "serverless_runs": 2}}))
    stale = K.violations({"last_dev_merge_age_s": 3601})
    assert any("REQ-1192 no merge to dev for 60 minutes" in v for v in stale)


def test_req_1401_a_coordinator_hosted_off_an_arclet_is_flagged():
    bad = C.state_gates({"coordinators": [{"name": "C91", "host": "mac"}]}, NOW)["capacity_floors"]
    assert any(l.startswith("REQ-1465 coordinator C91 runs on mac") for l in bad)
    ok = C.state_gates({"coordinators": [{"name": "C91", "host": "arclet-c91"}]}, NOW)["capacity_floors"]
    assert not any("REQ-1465" in l for l in ok)


def test_req_1401_a_missing_host_is_not_an_arclet():
    bad = C.state_gates({"coordinators": [{"name": "C91"}]}, NOW)["capacity_floors"]
    assert any(l.startswith("REQ-1465 coordinator C91 runs on None") for l in bad)


def test_req_1401_a_governor_refill_to_14_is_gated_without_a_builders_target():
    short = K.violations({"governor_refill_to": 14, "builders_live": 9, "backlog": 5})
    assert any("REQ-1401" in v and "up to 14 but 9 are live" in v for v in short)
    assert not any("REQ-1401" in v for v in K.violations({"governor_refill_to": 14, "builders_live": 14, "backlog": 5}))
    assert not any("REQ-1401" in v for v in K.violations({"governor_refill_to": 14, "builders_live": 9, "backlog": 0}))
