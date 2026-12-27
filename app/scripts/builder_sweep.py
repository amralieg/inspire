import time

STALL_AFTER_S = 900
YOUNG_LAUNCH_S = 300


def status(builder, now):
    state = str(builder.get("state") or "").upper()
    if state in ("DONE", "BLOCKED", "WAITING"):
        return state
    if builder.get("host_up") is False:
        return "OFFLINE"
    if now - float(builder.get("started") or 0) < YOUNG_LAUNCH_S:
        return "LIVE"
    return "STALLED" if now - float(builder.get("last_push") or 0) > STALL_AFTER_S else "LIVE"


ACTIONS = {"DONE": "close", "WAITING": "close", "BLOCKED": "escalate", "STALLED": "resume", "OFFLINE": "replace"}
NEVER = ("pause", "stop")
assert not set(ACTIONS.values()) & set(NEVER)


def restart_needed(app_state, walk_state):
    return app_state == "STARTING" and walk_state == "WAITING"


def action(builder, now):
    state = status(builder, now)
    if restart_needed(str(builder.get("app_state") or "").upper(), state):
        return "restart"
    return ACTIONS.get(state)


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


DISK_FREE_FLOOR_PCT = 20


def disk_lines(disk, floor=DISK_FREE_FLOOR_PCT):
    out = []
    if disk and float(disk.get("free_pct", 100)) < floor:
        out.append(f"disk {disk['free_pct']}% free, under {floor}%: clean up finished work")
    out += [f"{d}: finished and clean, creator removes it" for d in (disk or {}).get("finished", [])]
    return out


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


def waiting_line(builder):
    return f"{builder.get('id')} WAITING: {builder.get('run') or 'unknown run'}, rows not walked: {', '.join(builder.get('rows') or []) or 'none'}"


def due_line(req, due, now):
    return f"{req} due {due}: " + ("OVERDUE" if str(now) > str(due) else "on time")


FEATURE_FLOOR = 4


def below_floor(builders, now, floor=6, kind=None):
    return max(0, floor - sum(1 for b in builders if status(b, now) in ("LIVE", "STALLED") and (kind is None or (b.get("kind") or "feature") == kind)))


def below_feature_floor(builders, now, floor=FEATURE_FLOOR):
    return below_floor(builders, now, floor, "feature")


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


def close_if_resolved(review):
    return bool(review.get("resolved_on")) and not review.get("product_change")


CLEANUP_RULE = "delete what you created before you report DONE"


def briefs_without_cleanup_rule(builders):
    return [b.get("id") for b in builders if b.get("brief") and CLEANUP_RULE not in b["brief"]]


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
        out.extend(waiting_line(b) for b in data["builders"] if status(b, now) == "WAITING")
        if data.get("relay_to"):
            out.extend(relay_all(data["builders"], now, data["relay_to"]))
    for w in data.get("awaited", []):
        rest = continuation(w["steps"], w.get("done", []))
        if rest:
            out.append(f"{w['id']}: queued in order: {', '.join(rest)}")
    for c in data.get("rerun_cleanup", []):
        out.extend(f"{c['id']}: after rerun: {a}" for a in cleanup_after_rerun(c["app"], c["folder"], c.get("rerun_state")))
    if "beat" in data:
        out.append(beat_line(data["beat"]))
    out.extend(f"brief missing rule: {i}" for i in briefs_without_cleanup_rule(data.get("builders", [])))
    out.extend(f"close session {p['close']}: merge CI {p['ci']}, fast-forward at {p['fast_forward_at']}" for p in (close_plan(c["session"], c.get("ci")) for c in data.get("closes", [])))
    out.extend(f"close: {r['issue']} resolved on {r['resolved_on']}, no product change" for r in data.get("reviews", []) if close_if_resolved(r))
    for post in data.get("posts", []):
        out.append(post_line(post, data.get("now") or time.strftime("%Y-%m-%dT%H:%MZ", time.gmtime(now))))
    return out


def continuation(steps, done):
    return [s for s in steps if s not in done]


def cleanup_after_rerun(app, folder, rerun_state):
    return [f"delete app {app}", f"delete folder {folder}"] if str(rerun_state).upper() == "DONE" else []


def close_plan(session, ci):
    return {"close": session, "ci": ci or "unknown", "fast_forward_at": ":03"}
