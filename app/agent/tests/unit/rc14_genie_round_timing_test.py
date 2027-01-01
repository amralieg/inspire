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


def _build_budget_run(agent_ns, monkeypatch, stage_minutes, stages):
    import time as real_time

    clock = [real_time.time()]
    monkeypatch.setattr(real_time, "time", lambda: clock[0])

    class StageRunner(_FakeRunner):
        timeout_s = agent_ns["GENIE_CODE_TIMEOUT_S"]

        def __init__(self):
            super().__init__([{"exit": 0}] * 12)
            self.bounds = []

        def run(self, prompt, work_dir, schema=None, label=""):
            self.bounds.append(self.timeout_s)
            clock[0] += stage_minutes * 60
            return super().run(prompt, work_dir, schema, label)

    inst = _flow_inspire(agent_ns, [])
    inst.logger = MagicMock()
    inst._implement_emit = MagicMock(return_value=None)
    context = {"uc_id": "N01-U01", "key": (5150, "N01-U01", 1)}
    runner, outcomes = StageRunner(), []
    for label in stages:
        try:
            outcomes.append(inst._implement_genie_loop(context, runner, label, "write it", lambda work: (_ for _ in ()).throw(RuntimeError("preview failed"))))
        except agent_ns["ImplementGenieExhausted"] as error:
            outcomes.append(str(error))
    return runner, outcomes


def test_REQ_1576_the_stages_of_one_mvp_build_share_one_budget_and_the_last_ones_end_with_a_named_error(agent_ns, monkeypatch):
    assert agent_ns["IMPLEMENT_BUILD_BUDGET_S"] <= 90 * 60
    runner, outcomes = _build_budget_run(agent_ns, monkeypatch, 25, ["Dashboard", "Genie Agent", "App", "Alert"])
    assert len(runner.bounds) * 25 <= agent_ns["IMPLEMENT_BUILD_BUDGET_S"] // 60 + 25, f"rounds kept starting past the build budget: {runner.bounds}"
    assert len(outcomes) == 4 and all(isinstance(o, str) for o in outcomes)
    assert "budget of this MVP build" in outcomes[-1], outcomes[-1]


def test_REQ_1576_a_build_inside_its_budget_still_gets_every_round_of_every_stage(agent_ns, monkeypatch):
    runner, outcomes = _build_budget_run(agent_ns, monkeypatch, 1, ["Dashboard", "Genie Agent", "App", "Alert"])
    assert len(runner.bounds) == 4 * 3 and not any("budget of this MVP build" in o for o in outcomes), (runner.bounds, outcomes)


def test_REQ_1576_guard_four_failing_stages_never_run_one_mvp_build_past_two_hours(agent_ns, monkeypatch):
    runner, outcomes = _build_budget_run(agent_ns, monkeypatch, 25, ["Dashboard", "Genie Agent", "App", "Alert"])
    assert len(runner.bounds) * 25 <= 115, f"one MVP build ran {len(runner.bounds) * 25} min of rounds: {runner.bounds}"
    assert all(isinstance(o, str) and o for o in outcomes), outcomes


def _slow_fill_run(agent_ns, monkeypatch, round_minutes):
    import time as real_time

    from v140_implement_test import VALID, _fill

    clock = [real_time.time()]
    monkeypatch.setattr(real_time, "time", lambda: clock[0])

    class SlowRunner(_FakeRunner):
        timeout_s = agent_ns["GENIE_CODE_TIMEOUT_S"]

        def __init__(self):
            super().__init__([{"exit": 0, "final": _fill()}] * 12)
            self.bounds = []

        def run(self, prompt, work_dir, schema=None, label=""):
            self.bounds.append(self.timeout_s)
            clock[0] += round_minutes * 60
            return super().run(prompt, work_dir, schema, label)

    inst = _flow_inspire(agent_ns, [({"status": "failed", "error": "AnalysisException: slow join"}, 11, 100 + n) for n in range(12)])
    inst.logger = MagicMock()
    inst._implement_emit = MagicMock(return_value=None)
    runner = SlowRunner()
    spec = agent_ns["validate_implement_spec"](VALID)[0]
    outcome, _job, _fill_out = inst._implement_fill_and_preview("N01-U01", (5150, "N01-U01", 1), {}, spec, None, "/W/nb",
                                                                ["result_table", "run_profile"], runner, True)
    return runner, outcome


def test_REQ_1576_the_notebook_build_rounds_share_the_stage_budget_and_end_with_a_named_error(agent_ns, monkeypatch):
    """REQ-1576: the live MVP build on my-gcp (run 338770915946436, AI009UC001) spent 25+ min in one notebook Genie round and its
    record stayed "filling" past the walk's 30 min wait; the notebook rounds ran outside the stage and build budgets."""
    budget = agent_ns["IMPLEMENT_STAGE_BUDGET_S"]
    runner, outcome = _slow_fill_run(agent_ns, monkeypatch, 30)
    assert len(runner.bounds) * 30 * 60 <= budget + 30 * 60, f"notebook rounds kept starting past the stage budget: {runner.bounds}"
    assert runner.bounds[1] <= budget - 30 * 60, f"round 2 must get only the time left: {runner.bounds}"
    assert outcome["status"] == "failed" and "budget of this MVP build" in outcome["error"], outcome


def test_REQ_1576_a_late_notebook_build_shares_the_mvp_build_budget_with_the_stages_after_it(agent_ns, monkeypatch):
    import time as real_time

    from v140_implement_test import VALID, _fill

    clock = [real_time.time()]
    monkeypatch.setattr(real_time, "time", lambda: clock[0])
    inst = _flow_inspire(agent_ns, [({"status": "failed", "error": "boom"}, 11, 101)])
    inst.logger = MagicMock()
    inst._implement_emit = MagicMock(return_value=None)
    runner = _FakeRunner([{"exit": 0, "final": _fill()}] * 3)
    spec = agent_ns["validate_implement_spec"](VALID)[0]
    started = clock[0] - agent_ns["IMPLEMENT_BUILD_BUDGET_S"]
    outcome, _job, _fill_out = inst._implement_fill_and_preview("N01-U01", (5150, "N01-U01", 1), {"_implement_build_started": started},
                                                                spec, None, "/W/nb", ["result_table", "run_profile"], runner, True)
    assert not runner.prompts and "budget of this MVP build" in outcome["error"], (runner.prompts, outcome)


def test_REQ_1576_a_quick_notebook_build_still_gets_every_round(agent_ns, monkeypatch):
    runner, outcome = _slow_fill_run(agent_ns, monkeypatch, 1)
    assert len(runner.bounds) >= agent_ns["IMPLEMENT_MAX_GENIE_ROUNDS"] and "budget of this MVP build" not in str(outcome.get("error")), (runner.bounds, outcome)


def test_REQ_1576_a_shortened_last_round_does_not_shrink_the_round_cap_of_the_next_stage(agent_ns, monkeypatch):
    runner, _outcomes = _build_budget_run(agent_ns, monkeypatch, 25, ["Dashboard", "Genie Agent"])
    assert len(runner.bounds) == 4 and runner.bounds[2] > runner.bounds[1], f"stage 2 started from the shrunk bound of stage 1: {runner.bounds}"


def test_REQ_1576_a_self_repair_attempt_gets_only_the_time_left_of_the_mvp_build(agent_ns, monkeypatch):
    """REQ-1576: live walk run 715476908412189 (build 299988827251259): the notebook stage stopped at its budget after 44 min, then
    self-repair attempt 2 started the whole build with a fresh 90 min budget and the build stayed filling for 77 min."""
    import time as real_time

    from rc16_f_filter_cols_test import make_inspire

    clock = [real_time.time()]
    monkeypatch.setattr(real_time, "time", lambda: clock[0])
    monkeypatch.setattr(real_time, "sleep", lambda s: None)
    inst, starts = make_inspire(agent_ns), []

    def one(target, key, inflight):
        starts.append(target.get("_implement_build_started"))
        clock[0] += 50 * 60
        raise agent_ns["ImplementNotebookFailed"]("the notebook took too long")

    inst.logger = MagicMock()
    inst._implement_one_locked = one
    inst._implement_emit = lambda *a, **k: None
    inst._implement_update = lambda key, **fields: None
    inst._implement_notebook_undo = lambda uc_id, inflight: None
    inst._implement_stopped_fields = lambda key, inflight: {}
    inst._implement_failure_message = lambda error, known: str(error)
    inst._implement_failed = lambda uc_id, key, message, extra, fields: message
    inst._implement_repair = lambda uc_id, step, error, message, attempt, history: {"kind": "repair", "why": "retry", "feedback": "x"}
    inst._implement_repairing = lambda *a, **k: None
    inst._implement_attempts({"use_case_id": "N01-U01", "spec_json": {"use_case_id": "N01-U01"}}, "N01-U01", (1, "N01-U01", 1))
    assert len(starts) == 2 and starts[0] and starts[0] == starts[1], f"each attempt restarted the build budget: {starts}"
