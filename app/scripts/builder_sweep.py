#!/usr/bin/env python3
import sys
import time

STALL_AFTER_S = 900
YOUNG_LAUNCH_S = 300


def status(builder, now):
    state = str(builder.get("state") or "").upper()
    if state in ("DONE", "BLOCKED", "WAITING"):
        return state
    if now - float(builder.get("started") or 0) < YOUNG_LAUNCH_S:
        return "LIVE"
    return "STALLED" if now - float(builder.get("last_push") or 0) > STALL_AFTER_S else "LIVE"


ACTIONS = {"DONE": "close", "WAITING": "close", "BLOCKED": "escalate", "STALLED": "resume"}
NEVER = ("pause", "stop")
assert not set(ACTIONS.values()) & set(NEVER)


def action(builder, now):
    return ACTIONS.get(status(builder, now))


def line(builder, now):
    ago = int(now - float(builder.get("last_push") or 0))
    tag = f" [{builder['req']} {builder.get('kind') or 'feature'}]" if builder.get("req") else ""
    return f"{builder.get('id')}{tag}: {status(builder, now)}, last push {ago}s ago" + (f", {action(builder, now)}" if action(builder, now) else "")


def sweep(builders, now):
    return [line(b, now) for b in builders]


def summary(builders, now, limit=1024):
    out, size = [], 0
    for i, text in enumerate(sweep(builders, now)):
        if size + len(text) + 1 > limit - 20:
            out.append(f"+{len(builders) - i} more")
            break
        out.append(text)
        size += len(text) + 1
    return "\n".join(out)


def main(argv=None):
    import json
    args = argv if argv is not None else sys.argv[1:]
    data = json.load(open(args[0])) if args else json.load(sys.stdin)
    builders = data.get("builders", []) if isinstance(data, dict) else data
    now = time.time()
    print(summary(builders, now))
    for text in report(data, now):
        print(text)
    return 1 if any(action(b, now) for b in builders) else 0



def finished(builders, now):
    return [b["id"] for b in builders if status(b, now) in ("DONE", "BLOCKED", "WAITING")]


LIVE_TARGET = 14


def open_slots(builders, now, target=LIVE_TARGET):
    return max(0, target - sum(1 for b in builders if status(b, now) in ("LIVE", "STALLED")))


def refill_plan(builders, now):
    return {"close": finished(builders, now), "open": open_slots(builders, now), "target": LIVE_TARGET}


def checks_line(ci, mvp):
    return f"CI {ci.get('id', 'unknown')}: {ci.get('state', 'unknown')}; MVP {mvp.get('id', 'unknown')}: {mvp.get('state', 'unknown')}"


def fast_forward_command(branch, target="dev"):
    return ["git", "merge", "--ff-only", branch] if branch and target == "dev" else []


def close_plan(session, ci):
    return {"close": session, "ci": ci or "unknown", "fast_forward_at": ":03"}


HANDOFF_COMPACTIONS = 5


def handoff_now(compactions):
    return int(compactions or 0) >= HANDOFF_COMPACTIONS


def relay(builder, now, to):
    state = status(builder, now)
    if state not in ("BLOCKED", "WAITING"):
        return None
    return f"relay to {to}: {builder.get('id')} {state}" + (f" (fix {builder['fix'][:9]})" if builder.get("fix") else "")


def relay_all(builders, now, to):
    return [m for m in (relay(b, now, to) for b in builders) if m]


def restart_needed(app_state, walk_state):
    return app_state == "STARTING" and walk_state == "WAITING"


def close_if_resolved(review):
    return bool(review.get("resolved_on")) and not review.get("product_change")


def waiting_line(builder):
    return f"{builder.get('id')} WAITING: {builder.get('run') or 'unknown run'}, rows not walked: {', '.join(builder.get('rows') or []) or 'none'}"


CLEANUP_RULE = "delete what you created before you report DONE"


def with_cleanup_rule(brief):
    return brief if CLEANUP_RULE in brief else brief.rstrip("\n") + "\n" + CLEANUP_RULE + "\n"


def superseded(branch, resolved_by):
    return f"{branch}: superseded by {resolved_by}" if resolved_by else f"{branch}: live"


def missing_rows(reqs, ledger_ids):
    return sorted(set(reqs) - set(ledger_ids))


def unwalked(rows):
    return [r["id"] for r in rows if str(r.get("result") or "").upper() not in ("PASS", "FAIL")]


def after_walk(results, app, finished):
    if not finished:
        return []
    return [f"read {results}", f"delete app {app}"]


def rows_line(rows):
    return "; ".join(f"{r['id']} {str(r.get('result') or 'WAITING').upper()}" for r in rows)


def blocked_on(builder, target):
    return f"{builder.get('id')} WAITING on {target}" if status(builder, 0) == "WAITING" else None


def continuation(steps, done):
    return [s for s in steps if s not in done]


def cleanup_after_rerun(app, folder, rerun_state):
    return [f"delete app {app}", f"delete folder {folder}"] if str(rerun_state).upper() == "DONE" else []


def merge_report(ci_state, sha):
    return f"merge dev {sha}" if str(ci_state).upper() == "SUCCESS" and sha else None


def clock_skew(stamp_epoch, now_epoch, limit_s=60):
    return abs(float(stamp_epoch) - float(now_epoch)) > limit_s


def deadline_report(on_dev, failing_step, fixer):
    if on_dev:
        return "on dev"
    return f"failing step {failing_step or 'unknown'}, fix builder {fixer or 'none'}"


BURN_CAP_USD_H = 16


def burn_ok(spend_usd, hours):
    return float(spend_usd) <= BURN_CAP_USD_H * float(hours)


def bundled(merges):
    return [m["sha"] for m in merges if len(set(m.get("lanes") or [])) > 1]


def past_due(done_at, due, now):
    return not done_at and str(now) > str(due)


def due_line(req, due, now):
    return f"{req} due {due}: " + ("OVERDUE" if str(now) > str(due) else "on time")


def below_floor(builders, now, floor=6):
    return max(0, floor - sum(1 for b in builders if status(b, now) in ("LIVE", "STALLED")))


def beat_has_milestones(beat):
    return bool(beat.get("milestones")) and all(m.get("date") for m in beat["milestones"])


def handover_next(h):
    if not h.get("rolled"):
        return "rollover" if handoff_now(h.get("compactions")) else None
    if not h.get("received"):
        return "wait for RECEIVED"
    if not h.get("go_sent"):
        return "send GO"
    if not h.get("old_cron_deleted"):
        return "delete old cron"
    return "handover complete" if h.get("ack") else "wait for GO ACK"


def run_post_line(post):
    missing = [k for k in ("run_id", "state", "due") if not post.get(k)]
    if missing:
        return "run post: missing " + ", ".join(missing)
    return f"run post: {post['run_id']} {post['state']} due {post['due']}"


def running_line(builders, now, target=6):
    live = sum(1 for b in builders if status(b, now) == "LIVE")
    missing = below_floor(builders, now, target)
    return f"running {live}/{target}" + (f", missing {missing}" if missing else "")


BEAT_FIELDS = ("run_id", "due", "status_608", "sha", "builders")


def beat_line(beat):
    missing = [k for k in BEAT_FIELDS if not beat.get(k)]
    return "beat: missing " + ", ".join(missing) if missing else "beat: complete, builders " + ", ".join(beat["builders"])


def post_line(post, now_iso):
    if post.get("posted_at"):
        return f"{post['req']} posted {post['posted_at']}"
    return due_line(post["req"], post["due"], now_iso)


def report(data, now):
    out = []
    if not isinstance(data, dict):
        return out
    step = handover_next(data["handover"]) if "handover" in data else None
    if step:
        out.append(f"handover: {step}")
    if "run_post" in data:
        out.append(run_post_line(data["run_post"]))
    if "builders" in data:
        out.append(running_line(data["builders"], now))
    if "beat" in data:
        out.append(beat_line(data["beat"]))
    for post in data.get("posts", []):
        out.append(post_line(post, data.get("now") or time.strftime("%Y-%m-%dT%H:%MZ", time.gmtime(now))))
    return out


if __name__ == "__main__":
    sys.exit(main())
