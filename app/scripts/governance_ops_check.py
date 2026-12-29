READY_MIN = 14


def ready_queue_lines(slots, fmt="REQ-1096 ready queue {} of {}"):
    if not slots:
        return []
    ready, want = len(slots.get("ready", [])), slots.get("ready_min", READY_MIN)
    return [fmt.format(ready, want)] if ready < want else []


def eta_lines(eta, now):
    sent = eta.get("sent_at")
    if sent is None:
        return ["REQ-1097 no committed RC ETA sent"] if now > eta["due"] else []
    if sent > eta["due"]:
        return [f"REQ-1097 RC ETA sent {int(sent - eta['due'])}s after its deadline"]
    return [] if eta.get("at") or (eta.get("unknown") and eta.get("missing_input")) else ["REQ-1097 ETA is neither a time nor unknown with its missing input"]


def walk_lines(rows):
    return [f"REQ-1100 {r['id']}: NOT-FOUND with the wizard open is a walk artefact, rerun it closed" if r.get("wizard_open") else f"REQ-1100 {r['id']}: NOT-FOUND is a product defect" for r in rows if r.get("status") == "NOT-FOUND"]


def report_lines(reports):
    return [f"REQ-1101 {r['id']}: DONE report without {' and '.join(k for k in ('sha', 'ci') if not r.get(k))}" for r in reports if r.get("state") == "DONE" and not (r.get("sha") and r.get("ci"))]


def commitment_lines(commitments, now):
    return [f"REQ-0822 {c['id']}: due {int(c['due'])}, no live run id and not closed" for c in commitments if now > c["due"] and not (c.get("closed") or c.get("run_id") or c.get("walk_closed"))]


def violations(s, now):
    return ready_queue_lines(s.get("slots", {})) + (eta_lines(s["eta"], now) if "eta" in s else []) + walk_lines(s.get("walk_rows", [])) + report_lines(s.get("reports", [])) + commitment_lines(s.get("commitments", []), now)
