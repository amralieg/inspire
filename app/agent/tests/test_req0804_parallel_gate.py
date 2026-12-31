import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_serverless_ci import SHA, GateApi, ci  # noqa: E402

PROFILES = ["my-aws", "my-uae", "my-gcp"]
SUITES = ["py", "backend", "shell", "frontend"]


class Recorder(GateApi):
    def __init__(self, profile, log):
        super().__init__()
        self.profile, self.log = profile, log

    def post(self, path, body):
        self.log.append(("submit", self.profile))
        return super().post(path, body)

    def get(self, path):
        self.log.append(("poll", self.profile))
        return super().get(path)


def is_parallel(gate_fn):
    log = []
    apis = {p: Recorder(p, log) for p in PROFILES}
    gate_fn(SHA, ".", PROFILES, SUITES, apis, poll=0, out=lambda _l: None)
    kinds = [k for k, _ in log]
    submits = [p for k, p in log if k == "submit"]
    if "poll" in kinds and "submit" in kinds[kinds.index("poll"):]:
        return False
    return set(submits) == set(PROFILES)


def serial_gate(sha, repo, profiles, suites, apis, poll=0, out=print):
    for suite, shard in ci.gate_jobs(suites):
        args = ci.parse_args(["--profile", profiles[0], "--sha", sha, "--suite", suite, "--shard", shard, "--repo", repo])
        try:
            rid = ci.submit(args, apis[profiles[0]])
        except ValueError:  # a suite refused before submit, as in the real gate
            continue
        ci.poll_state(apis[profiles[0]], rid)
    return 0


def test_planted_serial_single_profile_gate_is_caught():
    assert is_parallel(serial_gate) is False


def test_real_gate_submits_everything_before_polling_across_every_profile():
    assert is_parallel(ci.gate) is True
