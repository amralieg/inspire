"""Print the red set of serverless CI runs: each red shard (its last attempt) and the failing test names it printed.

Usage: python app/scripts/ci/ci_reds.py PROFILE:RUN_ID [PROFILE:RUN_ID ...]
One JSON line per run: state, the red shards, the shards that went red and then green on a retry, and the failing tests.
Two runs of the same SHA agree when their "red" lists match (C92-CI-FLAKE-TIMING).
"""
import collections
import json
import subprocess
import sys


def cli(profile, *args):
    out = subprocess.run(["databricks", *args, "--profile", profile, "-o", "json"], capture_output=True, text=True).stdout
    return json.loads(out[out.index("{"):]) if "{" in out else {}


def failing_tests(logs):
    marks = ("✖ ", "FAILED ", "ERROR ", "::fail", "::error")
    seen = []
    for line in (logs or "").splitlines():
        s = line.strip()
        if s.startswith(marks) and "failing tests" not in s and s[:140] not in seen:
            seen.append(s[:140])
    return seen


def reds(profile, run_id):
    d = cli(profile, "jobs", "get-run", str(run_id))
    if not d:
        return {"run": run_id, "profile": profile, "state": "NOT_FOUND"}
    last = {}
    tries = collections.Counter()
    for t in d.get("tasks", []):
        key = t["task_key"]
        tries[key] += 1
        if key not in last or t.get("attempt_number", 0) >= last[key].get("attempt_number", 0):
            last[key] = t
    red, tests = [], {}
    for key, t in sorted(last.items()):
        st = t["state"]
        if st.get("life_cycle_state") == "TERMINATED" and st.get("result_state") not in ("SUCCESS", "EXCLUDED"):
            red.append(key)
            tests[key] = failing_tests(cli(profile, "jobs", "get-run-output", str(t["run_id"])).get("logs"))
    pending = sorted(k for k, t in last.items() if t["state"].get("life_cycle_state") not in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"))
    flaky = sorted(k for k, t in last.items() if tries[k] > 1 and t["state"].get("result_state") == "SUCCESS")
    s = d["state"]
    return {"run": run_id, "profile": profile, "name": d.get("run_name"), "state": s.get("life_cycle_state"),
            "result": s.get("result_state"), "shards": len(last), "pending": len(pending), "red": red,
            "green_on_retry": flaky, "tests": tests}


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        profile, run_id = arg.split(":")
        print(json.dumps(reds(profile, run_id), ensure_ascii=False))
