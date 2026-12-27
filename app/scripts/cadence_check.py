from datetime import datetime, timezone

import builder_sweep

MIN_FEATURE_BUILDERS = 4


def stamp(text):
    return datetime.fromisoformat(text.strip().replace("Z", ""))


def gaps(stamps, max_min, now=None):
    times = sorted(stamp(s) for s in stamps if s.strip())
    if now is not None and times:
        times.append(datetime.fromtimestamp(now, timezone.utc).replace(tzinfo=None))
    return [f"no entry between {a.isoformat()} and {b.isoformat()} (over {max_min} min)" for a, b in zip(times, times[1:]) if (b - a).total_seconds() > max_min * 60]


def failures(rows):
    out = [f"{f['id']}: failure has neither a fix commit nor a defect id" for f in rows if not str(f.get("fix_commit") or "").strip() and not str(f.get("defect_id") or "").strip()]
    return out + [f"{f['id']}: rerun without a fix" for f in rows if f.get("rerun_without_fix")]


def feature_slots(state, now):
    live = [b for b in state.get("builders", []) if builder_sweep.status(b, now) == "LIVE" and (b.get("kind") or "feature") == "feature"]
    return [f"ci running with {len(live)} live feature builders, need {MIN_FEATURE_BUILDERS}"] if state.get("ci_running") and len(live) < MIN_FEATURE_BUILDERS else []


def unmerged_green(lanes):
    return [f"{l['id']}: green lane not merged" for l in lanes if l.get("green") and not l.get("merged")]


def gates(state, now):
    return {
        "beat_cadence": gaps(state.get("beats", []), 30, now) if state.get("beats") else [],
        "selfwake_cadence": gaps(state.get("selfwake", []), 10, now) if state.get("selfwake") else [],
        "failure_triage": failures(state.get("failures", [])),
        "feature_slots": feature_slots(state, now),
        "green_lanes": unmerged_green(state.get("lanes", [])),
    }
