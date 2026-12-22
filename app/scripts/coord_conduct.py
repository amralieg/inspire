
def beat_violation(beat_posted, merged, blocking_ci):
    if beat_posted and (merged or blocking_ci):
        return ""
    return "no beat posted" if not beat_posted else "no merge and no blocking CI run named"


def missing_followups(waiting, followups):
    return sorted(b for b in waiting if not followups.get(b))


def unrelayed_done(done_reports, relayed):
    return sorted(set(done_reports) - set(relayed))


def waiting_without_remaining(rows):
    return sorted(r["id"] for r in rows if r["state"] == "WAITING" and not r.get("remaining"))


def denied_not_escalated(denied, asks):
    return sorted(d for d in denied if d not in set(asks))


def ended_runs_without_dispatch(ended, dispatched):
    return sorted(r for r in ended if r not in set(dispatched))


def unacked_go(received, acked):
    return sorted(set(received) - set(acked))


def ff_without_full_ci(ff_targets, full_ci_green):
    return sorted(t for t in ff_targets if t not in set(full_ci_green))


def unrelayed_waiting(waiting_reports, relayed):
    return sorted(set(waiting_reports) - set(relayed))


def unanswered_governor(requests, answers):
    return sorted(r["id"] for r in requests if not (answers.get(r["id"]) or {}).get("status") or (r.get("missed") and not (answers.get(r["id"]) or {}).get("cause")))


def deadline_misses(idle_open, live, target, beat_posted, eta_answered):
    out = []
    if idle_open:
        out.append("idle sessions still open")
    if live < target:
        out.append("below the live target")
    if not beat_posted:
        out.append("no first beat")
    if not eta_answered:
        out.append("ETA not answered")
    return out


def refill_gaps(live, target, running_runs, watchers):
    return {"short": max(0, target - live), "unwatched": sorted(set(running_runs) - set(watchers))}


def unchecked_runs(required, checked):
    return sorted(set(required) - set(checked))


def tick_shortfall(live_after_tick, target):
    return max(0, target - live_after_tick)


def tick_excess(live_after_tick, target):
    return max(0, live_after_tick - target)


def unclosed_finished(finished, closed):
    return sorted(set(finished) - set(closed))


def status_unchecked(ci_checked, mvp_checked):
    return [n for n, ok in (("CI", ci_checked), ("MVP", mvp_checked)) if not ok]


def closable(builders):
    return sorted(b["id"] for b in builders if b["state"] in ("DONE", "BLOCKED", "WAITING"))


def audit(s):
    out = {}
    out["unacked_go"] = unacked_go(s.get("received", []), s.get("acked", []))
    out["ff_without_full_ci"] = ff_without_full_ci(s.get("ff_targets", []), s.get("full_ci_green", []))
    out["unrelayed_waiting"] = unrelayed_waiting(s.get("waiting_reports", []), s.get("relayed", []))
    out["unanswered_governor"] = unanswered_governor(s.get("requests", []), s.get("answers", {}))
    out["deadline_misses"] = deadline_misses(s.get("idle_open", False), s.get("live", 0), s.get("target", 0), s.get("beat_posted", True), s.get("eta_answered", True))
    out["refill_gaps"] = {k: v for k, v in refill_gaps(s.get("live", 0), s.get("target", 0), s.get("running_runs", []), s.get("watchers", [])).items() if v}
    out["unchecked_runs"] = unchecked_runs(s.get("required", []), s.get("checked", []))
    out["tick_shortfall"] = tick_shortfall(s.get("live_after_tick", 0), s.get("target", 0))
    out["tick_excess"] = tick_excess(s.get("live_after_tick", 0), s.get("target", 0))
    out["unclosed_finished"] = unclosed_finished(s.get("finished", []), s.get("closed", []))
    out["status_unchecked"] = status_unchecked(s.get("ci_checked", True), s.get("mvp_checked", True))
    out["closable"] = closable(s.get("builders", []))
    return {k: v for k, v in out.items() if v}


def main(argv=None):
    import json, sys
    argv = sys.argv[1:] if argv is None else argv
    r = audit(json.loads(open(argv[0]).read() if argv else sys.stdin.read()))
    print(json.dumps(r, sort_keys=True))
    return 1 if r else 0


if __name__ == "__main__":
    raise SystemExit(main())
