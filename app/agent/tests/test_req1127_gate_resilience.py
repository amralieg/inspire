"""REQ-1127, REQ-1132: the gate resubmits a run that ends INTERNAL_ERROR and cancels then relaunches a run that sits silent."""
import test_serverless_ci as base

ci = base.ci


class ScriptedApi(base.GateApi):
    def __init__(self, states):
        super().__init__()
        self.states, self.cancels = list(states), []

    def get(self, path):
        st = self.states.pop(0) if len(self.states) > 1 else self.states[0]
        return {"state": st}

    def post(self, path, body):
        if path.endswith("/runs/cancel"):
            self.cancels.append(body["run_id"])
            return {}
        return super().post(path, body)


OK = {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}
BROKEN = {"life_cycle_state": "INTERNAL_ERROR", "result_state": "FAILED"}
RUNNING = {"life_cycle_state": "RUNNING", "state_message": "same"}


def _run(api, **kw):
    lines = []
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": api}, poll=0, out=lines.append, **kw)
    return rc, lines


def test_internal_error_run_is_resubmitted_once_and_the_gate_passes():
    api = ScriptedApi([BROKEN, OK])
    rc, lines = _run(api)
    assert rc == 0 and sum(1 for p, _ in api.posts if p.endswith("/runs/submit")) == 2


def test_internal_error_twice_fails_the_gate():
    api = ScriptedApi([BROKEN])
    rc, lines = _run(api)
    assert rc == 1 and sum(1 for p, _ in api.posts if p.endswith("/runs/submit")) == 2


def test_silent_run_is_cancelled_and_relaunched_after_the_stall_window():
    api = ScriptedApi([RUNNING, RUNNING, RUNNING, RUNNING, OK])
    ticks = iter(range(0, 100000, 1000))
    rc, lines = _run(api, clock=lambda: next(ticks))
    assert rc == 0 and len(api.cancels) == 1 and sum(1 for p, _ in api.posts if p.endswith("/runs/submit")) == 2


def test_run_that_keeps_changing_state_is_left_alone():
    api = ScriptedApi([RUNNING, {"life_cycle_state": "RUNNING", "state_message": "other"}, OK])
    ticks = iter(range(0, 100000, 1000))
    rc, lines = _run(api, clock=lambda: next(ticks))
    assert rc == 0 and api.cancels == [] and sum(1 for p, _ in api.posts if p.endswith("/runs/submit")) == 1
