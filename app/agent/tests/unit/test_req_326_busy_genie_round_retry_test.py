"""REQ-326: an MVP build failed after 42 min when Genie's last build round exited 1 with a transient busy error (429/503/
REQUEST_LIMIT_EXCEEDED/TEMPORARILY_UNAVAILABLE). The fix is on dev: a busy round is asked again and is not a build round. This
file pins the row's own scenarios for every named busy marker."""
import pytest

from rc2_busy_retry_test import busy_round
from v140_implement_test import LOOP_CONTEXT, _FakeRunner, _loop_inspire

MARKERS = [
    "Genie error: REQUEST_LIMIT_EXCEEDED: the workspace is over its request limit",
    "Genie error: TEMPORARILY_UNAVAILABLE: try again later",
    "unexpected status 503 Service Unavailable",
    "HTTP 429 Too Many Requests",
]


@pytest.mark.parametrize("said", MARKERS)
def test_req_326_a_busy_exit_is_a_busy_answer(agent_ns, said):
    assert agent_ns["implement_busy"](said) is True


@pytest.mark.parametrize("said", MARKERS)
def test_req_326_busy_exits_in_the_last_round_are_asked_again_and_the_build_finishes(agent_ns, tmp_path, monkeypatch, said):
    monkeypatch.setitem(agent_ns, "_cancellable_sleep", lambda seconds: False)
    inst = _loop_inspire(agent_ns, tmp_path)
    busy = agent_ns["IMPLEMENT_BUSY_ROUNDS"]
    runner = _FakeRunner([busy_round(said)] * busy + [{"exit": 0}])
    deployed = []
    fields = inst._implement_genie_loop(LOOP_CONTEXT, runner, "Dashboard", "write it",
                                        lambda work: deployed.append(work) or {"dashboard_id": "d1"})
    assert fields == {"dashboard_id": "d1"} and len(deployed) == 1
    assert len(runner.prompts) == busy + 1
