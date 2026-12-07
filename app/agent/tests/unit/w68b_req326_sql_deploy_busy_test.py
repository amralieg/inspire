"""REQ-326: a busy answer from a SQL statement or an App deploy call is asked again with backoff, never fails the step on its own.
A refusal is not retried as busy (must-exclude)."""
import os
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from v140_implement_test import _loop_inspire  # noqa: E402

BUSY = "Databricks is busy: [REQUEST_LIMIT_EXCEEDED] the workspace is over its request limit (429)"
DENIED = "[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table main.s.t"


class _Api:
    def __init__(self, fails, said):
        self.calls, self.fails, self.said = 0, fails, said

    def do(self, method, path, **kwargs):
        self.calls += 1
        if self.calls <= self.fails:
            raise RuntimeError(self.said)
        return {"ok": True}


class _Spark:
    def __init__(self, fails, said):
        self.calls, self.fails, self.said = 0, fails, said

    def sql(self, statement, *args, **kwargs):
        self.calls += 1
        if self.calls <= self.fails:
            raise RuntimeError(self.said)
        return "rows"


@pytest.fixture
def inst(agent_ns, tmp_path, monkeypatch):
    monkeypatch.setitem(agent_ns, "_cancellable_sleep", lambda seconds: False)
    monkeypatch.setattr(agent_ns["time"], "sleep", lambda seconds: None, raising=False)
    return _loop_inspire(agent_ns, tmp_path)


def test_a_busy_sql_statement_is_asked_again_and_the_step_goes_on(inst):
    inst.spark = _Spark(2, BUSY)
    assert inst._implement_sql_retried("SELECT 1") == "rows"
    assert inst.spark.calls == 3


def test_a_busy_app_deploy_post_is_asked_again(inst):
    inst.w_client = type("W", (), {"api_client": _Api(2, BUSY)})()
    assert inst._implement_api("POST", "/api/2.0/apps/x/deployments", {"source_code_path": "/p"}) == {"ok": True}
    assert inst.w_client.api_client.calls == 3


def test_a_refusal_is_not_asked_again_as_busy(inst):
    inst.w_client = type("W", (), {"api_client": _Api(5, DENIED)})()
    with pytest.raises(RuntimeError):
        inst._implement_api("POST", "/api/2.0/apps/x/deployments", {})
    assert inst.w_client.api_client.calls == 1
    inst.spark = _Spark(5, DENIED)
    with pytest.raises(RuntimeError):
        inst._implement_sql_retried("SELECT 1")
    assert inst.spark.calls == 1
