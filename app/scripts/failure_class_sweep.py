import argparse
import json
import subprocess
import time

CLASS_REPOSITORY = "Failed to resolve package repository settings"


def failed_runs(api, hours, now=None):
    since = int(((now if now is not None else time.time()) - hours * 3600) * 1000)
    out, token = [], ""
    while True:
        page = api.get("/api/2.2/jobs/runs/list?completed_only=true&limit=25&start_time_from=%d%s" % (since, "&page_token=" + token if token else ""))
        out += [r for r in page.get("runs", []) if r.get("state", {}).get("result_state") in ("FAILED", "INTERNAL_ERROR", "TIMEDOUT")]
        token = page.get("next_page_token", "")
        if not token:
            return out


def sweep(api, hours, needle=CLASS_REPOSITORY, now=None):
    hits = []
    for run in failed_runs(api, hours, now):
        full = api.get("/api/2.2/jobs/runs/get?run_id=%s" % run["run_id"])
        msgs = [full.get("state", {}).get("state_message", "")] + [t.get("state", {}).get("state_message", "") for t in full.get("tasks", [])]
        text = " ".join(m for m in msgs if m)
        if needle.lower() in text.lower():
            hits.append({"run_id": run["run_id"], "job_id": full.get("job_id"), "run_name": full.get("run_name"), "principal": full.get("run_as_user_name") or full.get("creator_user_name"), "message": text[:300]})
    return hits


class Cli:
    def __init__(self, profile):
        self.profile = profile

    def get(self, path):
        return json.loads(subprocess.run(["databricks", "--profile", self.profile, "api", "get", path], check=True, capture_output=True, text=True).stdout)


def main(argv=None, api=None, out=print):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--hours", type=float, default=3)
    ap.add_argument("--needle", default=CLASS_REPOSITORY)
    a = ap.parse_args(argv)
    hits = sweep(api or Cli(a.profile), a.hours, a.needle)
    for h in hits:
        out(json.dumps(h))
    out("%s: %d run(s) in the last %sh hit %r" % (a.profile, len(hits), a.hours, a.needle))
    return 1 if hits else 0


if __name__ == "__main__":
    raise SystemExit(main())
