from datetime import datetime, timezone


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


def gates(state, now):
    return {
        "beat_cadence": gaps(state.get("beats", []), 30, now) if state.get("beats") else [],
        "selfwake_cadence": gaps(state.get("selfwake", []), 10, now) if state.get("selfwake") else [],
        "failure_triage": failures(state.get("failures", [])),
    }
