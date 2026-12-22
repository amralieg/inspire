#!/usr/bin/env python3
import sys

STALL_AFTER_S = 900


def status(builder, now):
    state = str(builder.get("state") or "").upper()
    if state in ("DONE", "BLOCKED"):
        return state
    return "STALLED" if now - float(builder.get("last_push") or 0) > STALL_AFTER_S else "LIVE"


ACTIONS = {"DONE": "close", "BLOCKED": "escalate", "STALLED": "resume"}
NEVER = ("pause", "stop")
assert not set(ACTIONS.values()) & set(NEVER)


def action(builder, now):
    return ACTIONS.get(status(builder, now))


def line(builder, now):
    ago = int(now - float(builder.get("last_push") or 0))
    return f"{builder.get('id')}: {status(builder, now)}, last push {ago}s ago" + (f", {action(builder, now)}" if action(builder, now) else "")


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
