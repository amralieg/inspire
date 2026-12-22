"""REQ-1280: while runs are unfinished the gate prints one HEARTBEAT line per poll with live, queued and done counts."""
import test_serverless_ci as base

ci = base.ci


class SlowApi(base.GateApi):
    def __init__(self):
        super().__init__()
        self.gets = 0

    def get(self, path):
        self.gets += 1
        if self.gets < 3:
            return {"state": {"life_cycle_state": "RUNNING", "state_message": "m%d" % self.gets}}
        return super().get(path)


def test_heartbeat_names_live_queued_and_done_each_poll_until_the_runs_end():
    lines = []
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": SlowApi()}, poll=0, note=lines.append)
    beats = [l for l in lines if l.startswith("HEARTBEAT")]
    assert rc == 0 and beats == ["HEARTBEAT live=1 queued=0 done=0", "HEARTBEAT live=1 queued=0 done=0"]


def test_a_gate_that_ends_on_the_first_poll_prints_no_heartbeat():
    lines = []
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi()}, poll=0, note=lines.append)
    assert not any(l.startswith("HEARTBEAT") for l in lines)
