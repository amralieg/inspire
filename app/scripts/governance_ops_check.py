SILENT_LIMIT = 1500
WAIT_LIMIT = 300


def slot_lines(slots, now):
    live, target, ready, want = slots.get("live", 0), slots.get("target", 0), len(slots.get("ready", [])), slots.get("ready_min", 0)
    late = " and the fill deadline passed" if now > slots.get("fill_deadline", now + 1) else ""
    out = [f"REQ-1094 REQ-1099 {live}/{target} slots filled, start {target - live}{late}"] if live < target else []
    out += [f"REQ-1096 ready queue {ready} of {want}"] if ready < want else []
    return out + [f"REQ-1095 {b['id']}: waiting {int(now - b['since'])}s without its run id handed over and closed" for b in slots.get("waiting", []) if now - b["since"] > WAIT_LIMIT and not (b.get("run_id") and b.get("closed"))]


def eta_lines(eta, now):
    sent = eta.get("sent_at")
    if sent is None:
        return ["REQ-1097 no committed RC ETA sent"] if now > eta["due"] else []
    if sent > eta["due"]:
        return [f"REQ-1097 RC ETA sent {int(sent - eta['due'])}s after its deadline"]
    return [] if eta.get("at") or (eta.get("unknown") and eta.get("missing_input")) else ["REQ-1097 ETA is neither a time nor unknown with its missing input"]


def stall_lines(sessions, now):
    return [f"REQ-1098 {x['name']}: silent {int(now - x['last_output'])}s, run not handed over" for x in sessions if x.get("state") == "live" and now - x["last_output"] > SILENT_LIMIT and not x.get("handed_over")]


def walk_lines(rows):
    return [f"REQ-1100 {r['id']}: NOT-FOUND with the wizard open is a walk artefact, rerun it closed" if r.get("wizard_open") else f"REQ-1100 {r['id']}: NOT-FOUND is a product defect" for r in rows if r.get("status") == "NOT-FOUND"]


def report_lines(reports):
    return [f"REQ-1101 {r['id']}: DONE report without {' and '.join(k for k in ('sha', 'ci') if not r.get(k))}" for r in reports if r.get("state") == "DONE" and not (r.get("sha") and r.get("ci"))]


def violations(s, now):
    return slot_lines(s.get("slots", {}), now) + (eta_lines(s["eta"], now) if "eta" in s else []) + stall_lines(s.get("sessions", []), now) + walk_lines(s.get("walk_rows", [])) + report_lines(s.get("reports", []))
