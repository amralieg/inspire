def classify_ci(failed_checks, drift_checks, flake_checks):
    if not failed_checks:
        return "CLEAN"
    if set(failed_checks) & set(drift_checks):
        return "REAL"
    if set(failed_checks) <= set(flake_checks):
        return "FLAKE"
    return "REAL"


def rebase_missing(done):
    return [s for s in ("ci", "review", "merge", "walk") if s not in done]


def walk_gate(blocking_runs):
    active = sorted(blocking_runs)
    return {"run": not active, "waiting_on": active, "cleanup_after": bool(active)}


def stray_runs(running, expected):
    return sorted(set(running) - set(expected))


def release_walks(needs, ended):
    return sorted(w for w, deps in needs.items() if set(deps) <= set(ended))


def walk_lines(s):
    out = [f"REQ-1435 walk {w['name']} started while runs {', '.join(g['waiting_on'])} still block it" for w in s.get("walk_starts", []) for g in [walk_gate(w.get("blocking_runs", []))] if not g["run"]]
    out += [f"REQ-1436 stray run {r}" for r in stray_runs(s.get("runs", []), s.get("expected_runs", []))]
    out += [f"REQ-1439 walk {w} still queued though the builds it needs have ended" for w in release_walks(s.get("walk_needs", {}), s.get("ended_runs", [])) if w in s.get("queued_walks", [])]
    return out


BURN_CAP_PER_H = 16.0


def burn_beat(spend_usd, hours, cap=BURN_CAP_PER_H):
    rate = spend_usd / hours if hours else 0.0
    return {"rate": rate, "action": "scout" if rate > cap else "continue"}
