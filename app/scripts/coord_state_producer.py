import argparse
import json
import os
import subprocess
import sys


def dev_merges_since(repo, ref, hours=1):
    out = subprocess.run(["git", "-C", repo, "rev-list", "--count", f"--since={hours}.hours.ago", ref], capture_output=True, text=True, check=True).stdout
    return int(out.strip() or 0)


def names_from_sessions(sessions, parent=None):
    rows = sessions.get("sessions", []) if isinstance(sessions, dict) else sessions
    return sorted({r.get("title") or r.get("name") for r in rows
                   if not r.get("archived") and str(r.get("state", "")).upper() not in ("STATE_ARCHIVED", "STATE_CLOSED", "CLOSED")
                   and (parent is None or r.get("parent_session_id") == parent)} - {None, ""})


def produce(state, *, dev_merges, serverless_runs, heartbeat_live, builders_visible, titles, merge_planned, rc_eta, slot_cap=None, visible_children=None, child_cap=None, visible_names=None):
    out = dict(state)
    out["hour"] = {"elapsed": True, "dev_merges": dev_merges, "serverless_runs": serverless_runs}
    out["takeover"] = {"heartbeat_live": bool(heartbeat_live), "builders_visible": bool(builders_visible)}
    out["cap_reply"] = {"titles": list(titles), "merge_planned": merge_planned, "rc_eta": rc_eta, **({"slot_cap": slot_cap} if slot_cap is not None else {})}
    if child_cap is not None:
        out["children"] = {"visible": len(visible_names) if visible_names is not None else (visible_children or 0), "cap": child_cap}
        if visible_names is not None:
            out["children"]["names"] = list(visible_names)
    return out


def main(argv):
    a = argparse.ArgumentParser()
    a.add_argument("state")
    a.add_argument("--repo", default=".")
    a.add_argument("--ref", default="origin/dev")
    a.add_argument("--serverless-runs", type=int, default=0)
    a.add_argument("--heartbeat-live", action="store_true")
    a.add_argument("--builders-visible", action="store_true")
    a.add_argument("--titles", default="")
    a.add_argument("--merge-planned", default="")
    a.add_argument("--rc-eta", default="")
    a.add_argument("--slot-cap", type=int)
    a.add_argument("--visible-children", type=int)
    a.add_argument("--child-cap", type=int)
    a.add_argument("--children-file")
    a.add_argument("--sessions-file")
    a.add_argument("--parent-session")
    x = a.parse_args(argv)
    names = json.load(open(x.children_file)) if x.children_file else None
    if x.sessions_file:
        names = names_from_sessions(json.load(sys.stdin if x.sessions_file == "-" else open(x.sessions_file)), x.parent_session)
    state = json.load(open(x.state)) if os.path.exists(x.state) else {}
    state = produce(state, dev_merges=dev_merges_since(x.repo, x.ref), serverless_runs=x.serverless_runs, heartbeat_live=x.heartbeat_live, builders_visible=x.builders_visible,
                    titles=[t for t in x.titles.split(",") if t], merge_planned=x.merge_planned, rc_eta=x.rc_eta, slot_cap=x.slot_cap, visible_children=x.visible_children, child_cap=x.child_cap,
                    visible_names=names)
    tmp = x.state + ".tmp"
    json.dump(state, open(tmp, "w"), indent=1)
    os.replace(tmp, x.state)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
