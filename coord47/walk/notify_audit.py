#!/usr/bin/env python3
"""Rule 7 audit: find Inspire jobs on my-uae with email/webhook notifications or an active schedule/trigger, and (--fix) strip them.

usage: notify_audit.py [--fix] [--sp <application id> ...]
Covers jobs created by: the walk SP, the Inspire App SPs (inspire-rc2g-uae, inspire-ai, plus --sp), and amr.ali when the job
name contains "inspire" (never semunity). --fix resets the job with the same settings minus job- and task-level
email_notifications / webhook_notifications / notification subscribers, and pauses schedule, trigger and continuous.
Every change is printed as one line: FIXED <job_id> <name> <what>. Nothing else is touched.
"""
import argparse, copy, json, os, subprocess, time

P = "my-uae"
WALK_SP = "7332c15d-aa7c-4a22-b18f-86b3d7e1f16f"
APP_SPS = ["2b2934d4-dc9f-4b87-9444-27cc4b82cc01", "83937fde-f1f8-4821-b252-2bd3c0c9d116"]
ME = "amr.ali@databricks.com"


def api(method, path, body=None):
    cmd = ["databricks", "api", method, path, "-p", P] + (["--json", json.dumps(body)] if body is not None else [])
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out) if out.strip() else {}


def subscribed(s):
    found = []
    def check(where, en, wn):
        if any((en or {}).get(k) for k in ("on_start", "on_success", "on_failure", "on_duration_warning_threshold_exceeded", "on_streaming_backlog_exceeded")):
            found.append(f"{where}.email_notifications")
        if any((wn or {}).get(k) for k in ("on_start", "on_success", "on_failure", "on_duration_warning_threshold_exceeded", "on_streaming_backlog_exceeded")):
            found.append(f"{where}.webhook_notifications")
    check("job", s.get("email_notifications"), s.get("webhook_notifications"))
    for t in s.get("tasks", []):
        check(f"task {t.get('task_key')}", t.get("email_notifications"), t.get("webhook_notifications"))
    for k in ("schedule", "trigger", "continuous"):
        if s.get(k) and s[k].get("pause_status", "UNPAUSED") != "PAUSED":
            found.append(f"{k} unpaused")
    return found


def address_count(s):
    """How many email addresses and webhook ids the settings carry (counts only: never the addresses themselves)."""
    emails = webhooks = 0
    for en, wn in [(s.get("email_notifications"), s.get("webhook_notifications"))] + [
            (t.get("email_notifications"), t.get("webhook_notifications")) for t in s.get("tasks", [])]:
        for k, v in (en or {}).items():
            if isinstance(v, list): emails += len(v)
        for k, v in (wn or {}).items():
            if isinstance(v, list): webhooks += len(v)
    return emails, webhooks


# NOTIFY-01: every FIXED/FOUND line is appended to a local log next to this folder AND to one central workspace log,
# because sessions run copies of this script that are never committed (the 'lost job id' of c49b_i33b).
CENTRAL_LOG = f"/Workspace/Users/{ME}/inspire_c47/notify_fixed.log"
LOCAL_LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ws", "notify_fixed.log")


def log_lines(lines):
    if not lines:
        return
    text = "".join(json.dumps(l, sort_keys=True) + "\n" for l in lines)
    try:
        os.makedirs(os.path.dirname(LOCAL_LOG), exist_ok=True)
        with open(LOCAL_LOG, "a") as fh: fh.write(text)
    except OSError as e:
        print(f"notify log: local append failed: {e}")
    try:  # append = export + concat + overwrite (rare writes; a lost race only costs a duplicate-free re-read next run)
        old = subprocess.run(["databricks", "workspace", "export", CENTRAL_LOG, "--format", "AUTO", "-p", P],
                             capture_output=True, text=True)
        tmp = f"/tmp/notify_fixed.{os.getpid()}"
        with open(tmp, "w") as fh: fh.write((old.stdout if old.returncode == 0 else "") + text)
        subprocess.run(["databricks", "workspace", "import", CENTRAL_LOG, "--file", tmp, "--format", "AUTO", "--overwrite", "-p", P],
                       check=True, capture_output=True, text=True)
        os.remove(tmp)
    except Exception as e:
        print(f"notify log: central append failed: {e}")


def strip(s):
    s = copy.deepcopy(s)
    s["email_notifications"] = {}
    s["webhook_notifications"] = {}
    for t in s.get("tasks", []):
        t.pop("email_notifications", None); t.pop("webhook_notifications", None)
        t.pop("notification_settings", None)
    for k in ("schedule", "trigger", "continuous"):
        if s.get(k):
            s[k]["pause_status"] = "PAUSED"
    return s


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--fix", action="store_true"); ap.add_argument("--sp", action="append", default=[])
    ap.add_argument("--label", default=os.environ.get("NOTIFY_LABEL", ""), help="who ran it (session/walk), recorded in the log")
    a = ap.parse_args()
    logged = []
    creators = {WALK_SP, *APP_SPS, *a.sp}
    jobs, token = [], ""
    while True:
        page = api("get", "/api/2.1/jobs/list?limit=100" + (f"&page_token={token}" if token else ""))
        jobs += page.get("jobs", [])
        token = page.get("next_page_token")
        if not token:
            break
    scanned = flagged = fixed = 0
    for j in jobs:
        c, name = j.get("creator_user_name", ""), (j.get("settings") or {}).get("name", "")
        mine = c == ME and "inspire" in name.lower() and "semunity" not in name.lower()
        if c not in creators and not mine:
            continue
        scanned += 1
        full = api("get", f"/api/2.1/jobs/get?job_id={j['job_id']}")
        found = subscribed(full.get("settings", {}))
        if not found:
            continue
        flagged += 1
        emails, webhooks = address_count(full.get("settings", {}))
        entry = {"utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "job_id": j["job_id"], "name": name, "creator": c,
                 "created_ms": full.get("created_time"), "found": found, "emails": emails, "webhooks": webhooks, "label": a.label}
        if a.fix:
            api("post", "/api/2.1/jobs/reset", {"job_id": j["job_id"], "new_settings": strip(full["settings"])})
            after = subscribed(api("get", f"/api/2.1/jobs/get?job_id={j['job_id']}").get("settings", {}))
            fixed += not after
            print(f"FIXED {j['job_id']} {name!r} creator {c}: removed {found} ({emails} email address(es), {webhooks} webhook(s)); left {after or 'nothing'}")
            logged.append({"event": "FIXED", **entry, "left": after})
        else:
            print(f"FOUND {j['job_id']} {name!r} creator {c}: {found} ({emails} email address(es), {webhooks} webhook(s))")
            logged.append({"event": "FOUND", **entry})
    log_lines(logged)
    print(f"NOTIFY AUDIT: {len(jobs)} jobs listed, {scanned} Inspire/walk jobs checked, {flagged} subscribed, {fixed} fixed")


if __name__ == "__main__":
    main()
