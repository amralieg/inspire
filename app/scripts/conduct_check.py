#!/usr/bin/env python3
import json
import pathlib
import sys

RULES = {}


def rule(name):
    def wrap(fn):
        RULES[name] = fn
        return fn
    return wrap


def check(name, data):
    return RULES[name](data)


def main(argv):
    name, path = argv[1], argv[2]
    found = check(name, json.loads(pathlib.Path(path).read_text()))
    for line in found:
        print("VIOLATION " + line)
    print("RESULT: " + ("FAIL" if found else "PASS"))
    return 1 if found else 0

@rule("builders")
def builders(d):
    out = []
    live = [b for b in d["builders"] if b.get("live", True)]
    if len(live) < d.get("need", 12):
        out.append("only %d live builders, need %d" % (len(live), d.get("need", 12)))
    for b in live:
        if b.get("kind") != "feature" and b.get("severity") not in ("Critical", "High"):
            out.append("%s on a row that is neither a feature nor Critical/High" % b["id"])
        if b.get("model") != "sonnet":
            out.append("%s is not Sonnet" % b["id"])
    return out

@rule("finish_by")
def finish_by(d):
    out = []
    open_rows = [r for r in d["rows"] if r["state"] not in ("DONE", "OUT", "SUPERSEDED")]
    if open_rows and d.get("eta") is None:
        out.append("ETA unknown with %d open rows" % len(open_rows))
    if open_rows and d["now"] > d["deadline"]:
        out.extend("%s open past %s" % (r["id"], d["deadline"]) for r in open_rows)
    return out

@rule("beat_check")
def beat_check(d):
    out = []
    if d["now"] - d["last_beat"] > d.get("max_age", 20):
        out.append("beat %d min stale" % (d["now"] - d["last_beat"]))
    if not d.get("beat_builders"):
        out.append("beat names no builders")
    closes = [c for c in d.get("closes", []) if c.get("sha") and c.get("on_dev")]
    if d["now"] >= d["close_deadline"] and len(closes) < 2:
        out.append("%d of 2 closes with a SHA on dev" % len(closes))
    return out

@rule("happy_path")
def happy_path(d):
    out = ["step %s is %s" % (s, d["steps"].get(s, "NOT_RUN")) for s in ("discover", "use_cases", "build", "mvp_app")
           if d["steps"].get(s) != "PASS"]
    if not d.get("app_tags"):
        out.append("App carries no tags")
    return out

@rule("stall_check")
def stall_check(d):
    out = []
    for w in d["walkers"]:
        if d["now"] - w["last_output"] > d.get("silent_max", 10) and not w.get("relaunched"):
            out.append("%s silent %d min, terminate and relaunch" % (w["id"], d["now"] - w["last_output"]))
    if d.get("idle_slots", 0) > 0:
        out.append("%d idle slots, refill" % d["idle_slots"])
    if d["now"] >= d["merge_deadline"] and not d.get("verified_merged"):
        out.append("no verified feature merged by the deadline")
    return out

@rule("walk_followups")
def walk_followups(d):
    need = {"FAILED": "diagnose", "SUCCESS": "read"}
    return ["%s %s needs a %s follow-up" % (r["id"], r["state"], need[r["state"]]) for r in d["runs"]
            if r["state"] in need and d["followups"].get(r["id"]) != need[r["state"]]]

@rule("go_orders")
def go_orders(d):
    out = ["%s not done within %d min of GO" % (o["action"], d.get("window", 5)) for o in d["orders"]
           if o.get("done_at") is None or o["done_at"] - d["go_at"] > d.get("window", 5)]
    if d.get("slots_filled", 0) < d.get("slots_needed", 4):
        out.append("%d of %d slots filled" % (d.get("slots_filled", 0), d.get("slots_needed", 4)))
    if d.get("eta_claimed") and d.get("features_on_dev", 0) < 4:
        out.append("ETA claimed with %d of 4 features on dev" % d.get("features_on_dev", 0))
    return out

@rule("walk_report")
def walk_report(d):
    out = []
    for step, views in sorted(d["steps"].items()):
        for view in ("desktop", "laptop"):
            if views.get(view) != "PASS":
                out.append("%s %s %s" % (step, view, views.get(view, "NOT_RUN")))
    return out

@rule("ttfuc_rerun")
def ttfuc_rerun(d):
    out = []
    if d["state"] == "FAILED" and not d.get("rerun_submitted"):
        out.append("failed run has no rerun")
    if d.get("measured") is not None and d["measured"] > d.get("baseline", 345):
        out.append("TTFUC %ds is over the %ds baseline" % (d["measured"], d.get("baseline", 345)))
    return out

@rule("undeclared_imports")
def undeclared_imports(d):
    import ast
    import re
    aliases = {"databricks-sdk": "databricks"}
    declared = set(d.get("declared", []))
    if d.get("requirements"):
        for line in pathlib.Path(d["requirements"]).read_text().splitlines():
            name = re.split(r"[\[<>=!~;\s]", line.strip().lower(), maxsplit=1)[0]
            if name and not name.startswith("#"):
                declared.add(aliases.get(name, name.replace("-", "_")))
    allowed = set(sys.stdlib_module_names) | declared | set(d.get("local", []))
    out = []
    for path in sorted(pathlib.Path(d["dir"]).glob("*.py")):
        for node in ast.walk(ast.parse(path.read_text())):
            names = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module or ""] if isinstance(node, ast.ImportFrom) and not node.level else []
            out.extend("%s imports %s" % (path.name, n.split(".")[0]) for n in names if n.split(".")[0] not in allowed)
    return sorted(set(out))

@rule("stallcheck")
def stallcheck(d):
    out = ["%s INTERNAL_ERROR not resubmitted" % r["id"] for r in d["runs"]
           if r["state"] == "INTERNAL_ERROR" and not r.get("resubmitted")]
    out += ["%s stalled, not archived" % s["id"] for s in d["sessions"] if s.get("stalled") and not s.get("archived")]
    if not d.get("watcher_live"):
        out.append("watcher not live")
    return out


if __name__ == "__main__":
    sys.exit(main(sys.argv))
