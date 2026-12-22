def stalled_sessions(sessions, now, silent_limit=1500):
    return [s["name"] for s in sessions if s.get("state") == "live" and now - s["last_output"] > silent_limit]


def slot_shortfall(live, target, now, deadline):
    return {"to_start": max(target - live, 0), "overdue": now > deadline and live < target}


def builder_reports(lines):
    import re
    found = {}
    for line in lines:
        m = re.match(r"\s*(\S+)\s+DONE\s+([0-9a-f]{7,40})\b", line)
        if m:
            found[m.group(1)] = m.group(2)
    return found


def stallcheck_summary(sessions, now, silent_limit=1500):
    live = [s for s in sessions if s.get("state") == "live"]
    stalled = stalled_sessions(sessions, now, silent_limit)
    return {"live": len(live), "stalled": stalled, "idle": [s["name"] for s in sessions if s.get("state") == "idle"]}


def handover_problems(go_ack, old_counts, new_counts, old_crons):
    problems = []
    if not go_ack:
        problems.append("no GO ACK")
    if old_counts != new_counts:
        problems.append("HANDOFF counts differ")
    if old_crons:
        problems.append("old crons not deleted")
    return problems


def unchanged_since(previous, current):
    return sorted(name for name, stamp in current.items() if previous.get(name) == stamp)

def builder_count_problem(live_builders, target=6):
    return [] if live_builders == target else [f"builders {live_builders}, must stay at {target}"]

def closure_problem(closed, now, deadline, state_text, need=2):
    if now < deadline or closed >= need or "why:" in state_text:
        return []
    return [f"{closed} of {need} features closed by deadline, no reason in state"]

def gate_problem(required, ran):
    return [f"gate {g} not run" for g in required if g not in ran]

def unmerged_clean(branches, on_dev, evidence):
    return [b for b in branches if b["done"] and b["ci_clean"] and (b["name"] not in on_dev or b["name"] not in evidence)]

def banned_merge_problem(merged_shas, banned):
    return [s for s in merged_shas for b in banned if s.startswith(b) or b.startswith(s)]

def compare_clean_pending(branches, compare_clean, merged):
    return [b for b in branches if b in compare_clean and b not in merged]


def sweep_actions(sessions):
    return {s["name"]: s["status"] for s in sessions if s["status"] in ("DONE", "BLOCKED", "STALL")}


def sweep_call_problem(scout_calls):
    return [] if scout_calls == 1 else [f"sweep used {scout_calls} scout calls, must use 1"]


def unacted_reports(reports, acted):
    return [n for n, s in reports.items() if s in ("DONE", "BLOCKED") and n not in acted]


def sweep_overdue(last_sweep, now, period=600):
    return now - last_sweep > period


def sweep_model_problem(model):
    return [] if "haiku" in model else [f"sweep ran on {model}, must be haiku"]


def pause_problem(state_text):
    return ["session paused"] if "paused" in state_text.lower() else []


def sweep_unacted_stalls(stalled, acted):
    return [n for n in stalled if n not in acted]


def sweep_size_problem(summary, limit=1024):
    return [] if len(summary.encode()) <= limit else [f"sweep summary over {limit} bytes"]


def unswept(live, swept):
    return sorted(set(live) - set(swept))


def walk_brief_problem(brief):
    low = brief.lower()
    return [] if "push" in low and "partial evidence" in low and "after each row" in low else ["walk brief lacks push of partial evidence after each row"]


def refill_pick(candidates):
    return min(candidates, key=lambda c: c["minutes_to_done"])["name"] if candidates else None


def burn_problem(rate, builders, ceiling=16, max_builders=6):
    return ([f"burn {rate}/h over {ceiling}"] if rate > ceiling else []) + ([f"{builders} builders over {max_builders}"] if builders > max_builders else [])


def seventh_builder_problem(builders, rate, ceiling=16):
    return (["seventh builder"] if builders > 6 else []) + ([f"burn {rate}/h over {ceiling}"] if rate > ceiling else [])


SHARED_TEST_SLOT_CAP = 3


def slot_cap_problem(slots, cap=SHARED_TEST_SLOT_CAP):
    return [] if slots <= cap else [f"{slots} shared test slots, cap is {cap}"]
