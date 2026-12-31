import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts", "live_walk"))
from submit_walk import job_spec


def test_req1431_walk_task_never_retries():
    t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", ["--row", "genie"])["tasks"][0]
    assert t["max_retries"] == 0
    assert t["spark_python_task"]["parameters"][-2:] == ["--row", "genie"]
