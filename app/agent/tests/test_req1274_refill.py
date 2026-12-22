"""REQ-1274: the gate keeps at most INSPIRE_CI_MAX_LIVE runs live and refills a slot as each run ends."""
import test_serverless_ci as base

ci = base.ci


class SlotApi(base.GateApi):
    def __init__(self):
        super().__init__()
        self.live, self.peak = set(), 0

    def post(self, path, body):
        out = super().post(path, body)
        self.live.add(out["run_id"])
        self.peak = max(self.peak, len(self.live))
        return out

    def get(self, path):
        self.live.discard(int(path.rsplit("=", 1)[1]))
        return super().get(path)


def test_gate_never_exceeds_the_live_cap_and_still_runs_every_shard():
    api, lines = SlotApi(), []
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["py"], {"my-aws": api}, poll=0, out=lines.append, env={"INSPIRE_CI_MAX_LIVE": "2"})
    assert rc == 0 and api.peak == 2 and len(api.posts) == 4


def test_without_a_cap_every_shard_is_live_at_once():
    api = SlotApi()
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["py"], {"my-aws": api}, poll=0, out=lambda l: None, env={})
    assert rc == 0 and api.peak == 4
