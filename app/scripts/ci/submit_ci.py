"""Submit one Inspire CI run (every suite shard) to Databricks serverless, with a cap on how many shards run at once.

C92-CI-FLAKE-TIMING: submitting all 105 shards at once ran each one 1.5x to 3.4x slower than the same shard alone, so tests
with a wall-clock budget went red on random shards and passed on the retry. Shards here are dealt into --max-parallel lanes;
each shard waits for the previous one in its lane (run_if ALL_DONE, so one red never skips the rest), so no more than
--max-parallel shards run at the same time. No test, timeout or threshold changes; retries default to 0 so the red set is the
real first-attempt result.

Usage: python app/scripts/ci/submit_ci.py --profile P --sha SHA --ci-dir DIR --base /Workspace/... [--label L] [--max-parallel 24]
DIR holds ci_task.py, ci_task.sh and its helpers; they are uploaded next to the results of this run.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time

# Suite and shard count, heaviest first so the slow shards start in the first wave.
SUITES = (("frontslow", 1), ("frontend", 64), ("shell", 12), ("python", 16), ("funit", 6), ("backend", 4),
          ("installer", 1), ("checks", 1))


def shards():
    return [(suite, i, n) for suite, n in SUITES for i in range(1, n + 1)]


LONG_POLE = "frontslow"  # one shard that runs about as long as a whole lane of the others; nothing waits behind it


def plan_tasks(sha, base, ci, max_parallel, retries=0):
    """Job tasks in max_parallel lanes: the long pole has a lane to itself, every other shard waits for the one
    max_parallel - 1 places before it, so at most max_parallel run at once."""
    if max_parallel < 2:
        raise ValueError("max_parallel must be at least 2")
    lanes = max_parallel - 1
    tasks, rest = [], []
    for suite, i, n in shards():
        task = {"task_key": f"{suite}_{i}of{n}", "environment_key": "e", "max_retries": retries,
                "spark_python_task": {"python_file": f"{ci}/ci_task.py", "parameters": [sha, suite, str(i), str(n), base, ci]}}
        if suite != LONG_POLE:
            if len(rest) >= lanes:
                task["depends_on"] = [{"task_key": rest[len(rest) - lanes]["task_key"]}]
                task["run_if"] = "ALL_DONE"
            rest.append(task)
        tasks.append(task)
    return tasks


def peak_parallel(tasks):
    """Most shards that can be running at once: tasks with no dependency start together; each chained one replaces one."""
    return sum(1 for t in tasks if not t.get("depends_on"))


def cli(profile, *args):
    done = subprocess.run(["databricks", *args, "--profile", profile, "-o", "json"], capture_output=True, text=True)
    out = done.stdout
    if done.returncode != 0 or "{" not in out:
        sys.exit(f"databricks {' '.join(args[:2])} failed: {(done.stderr or out).strip()[:400]}")
    return json.loads(out[out.index("{"):])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--sha", required=True)
    ap.add_argument("--ci-dir", required=True)
    ap.add_argument("--base", required=True, help="a /Workspace/... folder; results go under <base>/results/<sha>_<time>")
    ap.add_argument("--label", default="")
    ap.add_argument("--max-parallel", type=int, default=24)
    ap.add_argument("--retries", type=int, default=0)
    a = ap.parse_args()
    if not a.base.startswith("/Workspace/"):
        sys.exit("--base must start with /Workspace/")
    out = f"{a.base.rstrip('/')}/results/{a.sha[:10]}_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"
    ci = f"{out}/ci"
    subprocess.run(["databricks", "workspace", "mkdirs", ci, "--profile", a.profile], check=True, capture_output=True)
    subprocess.run(["databricks", "workspace", "import-dir", a.ci_dir, ci, "--overwrite", "--profile", a.profile],
                   check=True, capture_output=True)
    tasks = plan_tasks(a.sha, out, ci, a.max_parallel, a.retries)
    body = {"run_name": f"inspire CI {a.sha[:10]} {a.label}".strip(), "tasks": tasks,
            "environments": [{"environment_key": "e", "spec": {"client": "3"}}]}
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(body, f)
    try:
        run = cli(a.profile, "jobs", "submit", "--json", f"@{f.name}", "--no-wait")
    finally:
        os.unlink(f.name)
    print(json.dumps({"run_id": run.get("run_id"), "results": out, "tasks": len(tasks), "peak_parallel": peak_parallel(tasks)}))


if __name__ == "__main__":
    main()
