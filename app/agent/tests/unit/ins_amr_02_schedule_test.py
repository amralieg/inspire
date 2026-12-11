"""REQ-INS-AMR-02: a built MVP job keeps a daily 06:00 UTC schedule by default; the person can pick another cron or no schedule."""
import copy
import types

from v120_artifacts_support import FakeSpark
from v140_implement_test import VALID, _inspire, sdk_stub  # noqa: F401  (sdk_stub is a fixture)

DAILY = "0 0 6 * * ?"


def _spec(ns, **schedule):
    spec = copy.deepcopy(VALID)
    spec.pop("schedule", None)
    if schedule:
        spec["schedule"] = schedule
    out, errors = ns["validate_implement_spec"](spec)
    assert not errors, errors
    return out["schedule"]


def test_default_schedule_is_daily_0600_utc(agent_ns):
    assert _spec(agent_ns) == {"enabled": True, "cron": DAILY, "timezone": "UTC", "failure_emails": []}
    assert agent_ns["implement_schedule_cron"](None, "") == DAILY


def test_custom_schedule_is_kept_exactly(agent_ns):
    got = _spec(agent_ns, enabled=True, cron="0 30 8 ? * MON", timezone="UTC")
    assert got["enabled"] is True and got["cron"] == "0 30 8 ? * MON"


def test_no_schedule_stays_none(agent_ns):
    got = _spec(agent_ns, enabled=False, cron="")
    assert got["enabled"] is False and got["cron"] == ""


def _job(ns):
    inst = _inspire(ns, FakeSpark())
    calls = []
    inst.w_client = types.SimpleNamespace(jobs=types.SimpleNamespace(
        get=lambda job_id: types.SimpleNamespace(settings=types.SimpleNamespace(schedule=None)),
        update=lambda job_id, new_settings, fields_to_remove=None: calls.append((new_settings, fields_to_remove))))
    return inst, calls


def test_job_spec_default_custom_none(agent_ns, sdk_stub):
    inst, calls = _job(agent_ns)
    inst._implement_schedule("N01-U01", 7, _spec(agent_ns))
    assert calls[0][0].schedule.quartz_cron_expression == DAILY and calls[0][0].schedule.pause_status.value == "UNPAUSED"
    inst._implement_schedule("N01-U01", 7, _spec(agent_ns, enabled=True, cron="0 30 8 ? * MON", timezone="UTC"))
    assert calls[1][0].schedule.quartz_cron_expression == "0 30 8 ? * MON" and calls[1][1] is None
    inst._implement_schedule("N01-U01", 7, _spec(agent_ns, enabled=False, cron=""))
    assert calls[2][1] == ["schedule"] and calls[2][0].schedule is None
