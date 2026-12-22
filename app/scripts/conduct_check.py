import json, sys


RULES = {}


def rule(name):
    def reg(fn):
        RULES[name] = fn
        return fn
    return reg


@rule("idle")
def idle_sessions(data):
    lim = data.get("limit_min", 10)
    return [f"idle-open {s['id']} {s['idle_min']}m" for s in data["sessions"]
            if s["state"] in ("idle", "done", "blocked") and not s.get("closed") and s["idle_min"] > lim]


@rule("merge")
def merge_overdue(data):
    return [f"merge-overdue {l['id']}" for l in data["lanes"]
            if l["due"] < data["now"] and not l.get("merged") and not l.get("reason")]


@rule("issues")
def issue_counts(data):
    seen, out = {}, []
    for r in data["rows"]:
        if str(r["class"]).strip().lower() != "issue":
            continue
        if r["class"] != "Issue":
            out.append(f"non-canonical-class {r['id']} {r['class']}")
        seen[r["severity"]] = seen.get(r["severity"], 0) + 1
    want = data.get("reported")
    if want is not None and want != seen:
        out.append(f"count-mismatch reported={want} actual={seen}")
    return out


@rule("ci")
def ci_baseline(data):
    runs = set(data["ci_runs"])
    out = []
    if data["head"] not in runs:
        out.append(f"no-ci-run head={data['head']}")
    if data.get("baseline") not in runs:
        out.append(f"no-baseline-run baseline={data.get('baseline')}")
    return out


@rule("scout")
def scout_batches(data):
    return [f"inline-batch {b['id']} n={b['n']}" for b in data["batches"]
            if b["n"] >= 3 and b.get("via") != "scout"]


@rule("burn")
def cost_red(data):
    if data["burn_per_h"] > data.get("ceiling_per_h", 16) and data.get("builders_started_while_red", 0) > 0:
        return [f"builders-started-over-ceiling n={data['builders_started_while_red']} burn={data['burn_per_h']}"]
    return []


@rule("beat")
def beat_builders(data):
    out = []
    for b in data["beat"].get("builders", []):
        if not b.get("req") or b.get("kind") not in ("feature", "issue"):
            out.append(f"beat-builder-unlabelled {b.get('id')}")
    live = {s for s in data.get("live_builders", [])}
    listed = {b.get("id") for b in data["beat"].get("builders", [])}
    out += [f"beat-builder-missing {i}" for i in sorted(live - listed)]
    return out


@rule("selfwake")
def young_launch_verdict(data):
    lim = data.get("min_age_min", 10)
    return [f"young-launch-judged {s['id']} age={s['age_min']}m" for s in data["checks"]
            if s["age_min"] < lim and s.get("verdict") in ("stalled", "failed", "no-output")]


@rule("sweep")
def sweep_coverage(data):
    seen = set(data["sweep"].get("checked", []))
    return [f"sweep-missed {i}" for i in data["live"] if i not in seen]


@rule("rollover")
def forced_rollover(data):
    return [f"rollover-no-successor {c['id']}" for c in data["coordinators"]
            if c.get("hand_off_now") and not c.get("successor")]


@rule("handover")
def handover_received(data):
    out = []
    for h in data["handovers"]:
        if not h.get("go_sent"):
            out.append(f"handover-no-go {h['old']}")
        if not h.get("old_cron_deleted"):
            out.append(f"handover-old-cron-live {h['old']}")
    return out


@rule("handover_ack")
def handover_complete(data):
    return [f"handover-incomplete {h['old']}" for h in data["handovers"]
            if h.get("go_sent") and not (h.get("go_ack") and h.get("old_closed"))]


@rule("waiting")
def waiting_unhandled(data):
    return [f"waiting-unhandled {b['id']}" for b in data["builders"]
            if b["state"] == "waiting" and not (b.get("closed") and b.get("next_dispatched"))]


@rule("refill_gap")
def refill_gap(data):
    gap = data["target"] - data["live"]
    if gap > 0 and data.get("queued_briefs", 0) > 0:
        return [f"refill-gap live={data['live']} target={data['target']} queued={data['queued_briefs']}"]
    return []


@rule("finished_open")
def finished_open(data):
    return [f"finished-not-closed {b['id']}" for b in data["builders"]
            if b["state"] in ("done", "superseded", "blocked") and not b.get("closed")]


@rule("trim")
def trim_to_cap(data):
    out = []
    if data["live"] > data["cap"]:
        out.append(f"over-cap live={data['live']} cap={data['cap']}")
    out += [f"lookup-not-haiku {l['id']} model={l['model']}" for l in data.get("lookups", []) if l["model"] != "haiku"]
    return out


@rule("status_files")
def status_files(data):
    return [f"no-status-file {b['id']}" for b in data["builders"]
            if b["state"] == "running" and not b.get("status_file_checked")]


@rule("gated")
def gated_followups(data):
    return [f"gated-run-unwatched {r['id']}" for r in data["runs"]
            if r.get("gates_followup") and not r.get("watcher")]


@rule("handoff_counts")
def handoff_counts(data):
    out = []
    if data["received"] != data["sent"]:
        out.append(f"handoff-counts-differ sent={data['sent']} received={data['received']}")
    if not data.get("go_sent"):
        out.append("handoff-no-go")
    return out


@rule("stale_cron")
def stale_cron(data):
    return [f"stale-dispatch {d['id']}" for d in data["dispatches"]
            if d["by"] == data["old"] and d["t"] > data["go_t"]]


@rule("ack_takeover")
def ack_takeover(data):
    out = []
    if sorted(data["took_over"]) != sorted(data["old_builders"]):
        out.append("takeover-builders-differ")
    for k in ("watchers", "heartbeat", "refill"):
        if not data.get(k):
            out.append(f"takeover-missing-{k}")
    return out


@rule("received_reply")
def received_reply(data):
    return [f"received-without-go {h['new']}" for h in data["handshakes"]
            if h.get("received") and not h.get("go_sent")]


@rule("go_ack")
def go_ack(data):
    return [f"go-ack-not-owning {a['new']}" for a in data["acks"]
            if not (a.get("cron_live") and a.get("beat_posted"))]


@rule("resume")
def resume_check(data):
    out = []
    for k in ("handoff_check_ok", "cron_recreated", "queued_redispatched", "answered_first"):
        if not data.get(k):
            out.append(f"resume-missing-{k}")
    return out


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 2 or argv[0] not in RULES:
        print("usage: conduct_check.py <" + "|".join(sorted(RULES)) + "> <input.json>")
        return 2
    with open(argv[1]) as fh:
        found = RULES[argv[0]](json.load(fh))
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
