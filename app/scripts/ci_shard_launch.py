#!/usr/bin/env python3
"""REQ-1081: shard serverless CI/walk tasks round-robin across the my-* profiles and submit one job per profile.

- Walk tasks never go to my-uae (WALK_EXCLUDED); non-walk (pytest/frontend) tasks use all four.
- Task-level retry only for infra-looking failures (never for a red test): see classify().
Usage: ci_shard_launch.py --kind pytest|walk --shards N [--profiles a,b] [--dry-run] --python-file F [-- args]
"""
import argparse, json, subprocess, sys, tempfile

PROFILES = ["my-uae", "my-gcp", "my-adp", "my-aws"]
WALK_EXCLUDED = {"my-uae"}


def profiles_for(kind, profiles=PROFILES):
    out = [p for p in profiles if not (kind == "walk" and p in WALK_EXCLUDED)]
    if not out:
        raise ValueError(f"no usable profile for kind={kind!r}")
    return out


def assign(task_keys, kind="pytest", profiles=PROFILES):
    """Round-robin task keys over the usable profiles -> {profile: [task_key, ...]} (empty profiles omitted)."""
    usable = profiles_for(kind, profiles)
    plan = {}
    for i, key in enumerate(task_keys):
        plan.setdefault(usable[i % len(usable)], []).append(key)
    return plan


def classify(state):
    """Root cause of the 'INTERNAL_ERROR FAILED' runs (REQ-1081): a multi-task run whose task exits non-zero ends with
    life_cycle_state INTERNAL_ERROR + result_state FAILED, so the label is NOT an infra signal. Only a run with no task
    verdict (no 'Workload failed' / 'timed out' message) is infra. Returns 'test_red' | 'timeout' | 'infra' | 'ok'."""
    rs = state.get("result_state")
    msg = state.get("state_message", "") or ""
    if rs == "SUCCESS":
        return "ok"
    if rs == "TIMEDOUT" or "timed out" in msg.lower():
        return "timeout"
    if rs == "FAILED" and "Workload failed" in msg:
        return "test_red"
    return "infra"


def job_spec(run_name, task_keys, python_file, args=(), timeout_s=3600, env_version="4"):
    """One serverless submit spec. max_retries=1 at task level only, retry_on_timeout off: a red test or a timeout is
    never re-run, a task killed without a verdict is retried once."""
    tasks = [{"task_key": k, "environment_key": "e", "max_retries": 1, "retry_on_timeout": False,
              "timeout_seconds": timeout_s,
              "spark_python_task": {"python_file": python_file, "parameters": [*args, k]}} for k in task_keys]
    return {"run_name": run_name, "tasks": tasks, "environments": [{"environment_key": "e", "spec": {"client": env_version}}]}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--kind", choices=["pytest", "walk"], required=True)
    ap.add_argument("--shards", type=int, required=True)
    ap.add_argument("--profiles", default=",".join(PROFILES))
    ap.add_argument("--name", default="ci")
    ap.add_argument("--python-file", required=True)
    ap.add_argument("--timeout", type=int, default=3600)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("args", nargs="*")
    a = ap.parse_args(argv)
    keys = [f"{a.kind}_{i}of{a.shards}" for i in range(a.shards)]
    plan = assign(keys, a.kind, a.profiles.split(","))
    for profile, ks in plan.items():
        spec = job_spec(f"{a.name} {a.kind} {profile}", ks, a.python_file, a.args, a.timeout)
        if a.dry_run:
            print(json.dumps({"profile": profile, "tasks": ks}))
            continue
        f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
        r = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", profile, "-o", "json"],
                           capture_output=True, text=True)
        print(profile, r.stdout.strip(), r.stderr.strip()[:300])
    return 0


if __name__ == "__main__":
    sys.exit(main())
