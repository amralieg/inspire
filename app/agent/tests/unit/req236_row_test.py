"""REQ-236 row guard: an App waiting for access answers /api/records with the waiting state, not a 502.

Must-fail: the planted regression (records listed with the record writes, as before the fix) turns the same request into a non-200,
so the guard below catches it. Must-keep: the real shell answers 200 waiting_for_access.
"""
from rc2_fix_records_waiting_test import _records
from v236_waiting_for_access_test import refused_shell

import shell_core


def test_planted_records_as_write_route_is_caught(tmp_path, monkeypatch):
    monkeypatch.setattr(shell_core, "WRITE_ROUTE_NAMES", set(shell_core.WRITE_ROUTE_NAMES) | {"records"})
    status, body = _records(refused_shell(tmp_path))
    assert status != 200 or body.get("state") != "waiting_for_access"


def test_real_shell_answers_waiting_state_on_records(tmp_path):
    status, body = _records(refused_shell(tmp_path))
    assert status == 200 and body["state"] == "waiting_for_access"
