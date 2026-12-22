"""REQ-1277: each poll names every run still waited on, so the coordinator can relay a WAITING report per run."""
import test_serverless_ci as base

ci = base.ci


class OnePollApi(base.GateApi):
    def __init__(self):
        super().__init__()
        self.gets = 0

    def get(self, path):
        self.gets += 1
        if self.gets < 2:
            return {"state": {"life_cycle_state": "RUNNING"}}
        return super().get(path)


def test_waiting_line_names_suite_run_and_profile_for_each_unfinished_run():
    lines = []
    api = OnePollApi()
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": api}, poll=0, note=lines.append)
    waiting = [l for l in lines if l.startswith("WAITING")]
    assert len(waiting) == 1 and waiting[0].startswith("WAITING backend ") and waiting[0].endswith("@my-aws")


def test_no_waiting_line_when_every_run_ends_on_the_first_poll():
    lines = []
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi()}, poll=0, note=lines.append)
    assert not any(l.startswith("WAITING") for l in lines)
