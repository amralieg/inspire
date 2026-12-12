"""REQ-120 (rc14 L5): every Genie round of an Implement build logs its own minutes, and the round that finishes the
step carries them in its ended_success payload, so a slow build shows which round was slow."""
from unittest.mock import MagicMock

import pytest

from v140_implement_test import _FakeRunner, _flow_inspire


def test_each_genie_round_logs_its_minutes_and_the_finished_round_carries_them(agent_ns):
    inst = _flow_inspire(agent_ns, [])
    inst.logger = MagicMock()
    inst._implement_emit = MagicMock(return_value=None)
    runner = _FakeRunner([{"exit": 0}, {"exit": 0}])
    attempts = []

    def deploy(work):
        attempts.append(work)
        if len(attempts) == 1:
            raise RuntimeError("dataset decision_list failed: UNRESOLVED_COLUMN rank")
        return {"dashboard_id": "d1"}

    context = {"uc_id": "N01-U01", "key": (5150, "N01-U01", 1)}
    assert inst._implement_genie_loop(context, runner, "Dashboard", "write it", deploy) == {"dashboard_id": "d1"}

    round_lines = [c.args[0] for c in inst.logger.info.call_args_list if "[GENIE-ROUND]" in str(c.args[0])]
    assert len(round_lines) == 2, round_lines
    assert "N01-U01 Dashboard round 1 of up to" in round_lines[0] and " min, timed_out=False, exit=0" in round_lines[0]
    assert "round 2 of up to" in round_lines[1]

    finished = [c for c in inst._implement_emit.call_args_list if len(c.args) >= 5 and c.args[3] == "ended_success"]
    assert len(finished) == 1
    payload = finished[0].args[4]
    assert payload["round"] == 2 and isinstance(payload["round_minutes"], float) and payload["round_minutes"] >= 0


def test_a_genie_round_that_runs_past_its_time_bound_is_stopped_and_reported_as_timed_out(agent_ns, tmp_path):
    """REQ-120: a round that never finishes is killed at its bound (not left to run for 110 min) and says so."""
    from v140_implement_test import _python_popen, _runner

    assert agent_ns["GENIE_CODE_TIMEOUT_S"] <= 60 * 60, "the default round bound must stay well under the 110 min build"
    script = "import time\ntime.sleep(300)\n"
    runner = _runner(agent_ns, tmp_path, popen=_python_popen(script), timeout_s=1)
    result = runner.run("x", str(tmp_path / "w"))
    assert result["timed_out"] is True and result["exit"] != 0
    assert result["seconds"] < 30, f"the round ran {result['seconds']}s past its 1s bound"


def test_a_slow_genie_stage_is_capped_at_its_budget_across_rounds(agent_ns, monkeypatch):
    """REQ-120: a build stage (all its Genie rounds plus deploys) is capped at IMPLEMENT_STAGE_BUDGET_S; the live MVP build ran
    its notebook stage 56 min over 3 rounds. A fake clock makes each round take 30 min: round 2 gets only the time left, and no
    third round starts."""
    import time as real_time

    budget = agent_ns.get("IMPLEMENT_STAGE_BUDGET_S", 40 * 60)
    assert budget <= 40 * 60
    clock = [real_time.time()]
    monkeypatch.setattr(real_time, "time", lambda: clock[0])

    class SlowRunner(_FakeRunner):
        timeout_s = agent_ns["GENIE_CODE_TIMEOUT_S"]

        def __init__(self):
            super().__init__([{"exit": 0}] * 3)
            self.bounds = []

        def run(self, prompt, work_dir, schema=None, label=""):
            self.bounds.append(self.timeout_s)
            clock[0] += 30 * 60
            return super().run(prompt, work_dir, schema, label)

    inst = _flow_inspire(agent_ns, [])
    inst.logger = MagicMock()
    inst._implement_emit = MagicMock(return_value=None)
    runner = SlowRunner()

    def deploy(work):
        raise RuntimeError("preview failed")

    context = {"uc_id": "N01-U01", "key": (5150, "N01-U01", 1)}
    with pytest.raises(agent_ns["ImplementGenieExhausted"]):
        inst._implement_genie_loop(context, runner, "Dashboard", "write it", deploy)
    assert len(runner.bounds) == 2, f"a third round started after the stage budget: {runner.bounds}"
    assert runner.bounds[1] <= budget - 30 * 60, f"round 2 must get only the time left: {runner.bounds}"
