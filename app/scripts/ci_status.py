#!/usr/bin/env python3
"""REQ-1560: make a GitHub CI result readable by an agent.

  ci_status.py --repo OWNER/NAME --sha SHA [--json]

Prints one line per job (`<conclusion> <workflow> / <job>`) and a final `RESULT: PASS|FAIL|PENDING|UNREADABLE` line.
Exit 0 only for PASS, 1 for FAIL, 2 for PENDING, 3 for UNREADABLE (rate limit, bad token, not found; the reason is printed, never a stack trace).
A token from GH_TOKEN or GITHUB_TOKEN is used when present; a rejected token (401) is retried once without it, because public data needs none.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request

API = "https://api.github.com"
GOOD = {"success", "skipped", "neutral"}


class Unreadable(Exception):
    pass


def http_get(url, token=None):
    """(status, headers, body) for one GET; HTTP errors are returned, not raised."""
    req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "ci-status"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, dict(r.headers), r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode()
    except urllib.error.URLError as e:
        raise Unreadable("network: %s" % e.reason)


def get_json(url, token=None, get=http_get):
    status, headers, body = get(url, token)
    if status == 401 and token:  # an invalid token blocks public reads; retry anonymously
        status, headers, body = get(url, None)
    headers = {k.lower(): v for k, v in headers.items()}
    if status in (403, 429) and headers.get("x-ratelimit-remaining") == "0":
        raise Unreadable("rate limit exhausted, resets at epoch %s (set GH_TOKEN to raise it)" % headers.get("x-ratelimit-reset", "?"))
    if status != 200:
        raise Unreadable("HTTP %s from %s" % (status, url))
    return json.loads(body)


def fetch_jobs(repo, sha, token=None, get=http_get):
    """[{name, status, conclusion}] for every check run of the commit, all pages."""
    jobs, page = [], 1
    while True:
        data = get_json("%s/repos/%s/commits/%s/check-runs?per_page=100&page=%d" % (API, repo, sha, page), token, get)
        runs = data.get("check_runs", [])
        jobs += [{"name": r["name"], "status": r["status"], "conclusion": r.get("conclusion")} for r in runs]
        if len(runs) < 100:
            return jobs
        page += 1


def verdict(jobs):
    if not jobs:
        return "PENDING"  # no check run yet is not a pass
    if any(j["status"] != "completed" for j in jobs):
        return "FAIL" if any(j["status"] == "completed" and j["conclusion"] not in GOOD for j in jobs) else "PENDING"
    return "PASS" if all(j["conclusion"] in GOOD for j in jobs) else "FAIL"


def new_failures(base, head):
    """REQ-0869: names of jobs that fail on head and did not fail on base."""
    def failed(jobs):
        return {j["name"] for j in jobs if j["status"] == "completed" and j["conclusion"] not in GOOD}
    return sorted(failed(head) - failed(base))


def report(jobs):
    lines = ["%s %s" % (j["conclusion"] if j["status"] == "completed" else j["status"], j["name"]) for j in jobs]
    return lines + ["RESULT: " + verdict(jobs)]


EXIT = {"PASS": 0, "FAIL": 1, "PENDING": 2}


def main(argv=None, get=http_get, out=print):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", required=True)
    ap.add_argument("--sha", required=True)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--base-sha")
    args = ap.parse_args(argv)
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    try:
        jobs = fetch_jobs(args.repo, args.sha, token, get)
    except Unreadable as e:
        out("RESULT: UNREADABLE (%s)" % e)
        return 3
    if args.base_sha:
        try:
            out("NEW-FAILURES: %d" % len(new_failures(fetch_jobs(args.repo, args.base_sha, token, get), jobs)))
        except Unreadable as e:
            out("RESULT: UNREADABLE (%s)" % e)
            return 3
    if args.json:
        out(json.dumps({"result": verdict(jobs), "jobs": jobs}))
    else:
        for line in report(jobs):
            out(line)
    return EXIT[verdict(jobs)]


if __name__ == "__main__":
    sys.exit(main())
