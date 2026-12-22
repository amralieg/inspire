import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import coord_ops as C

CHECKS = {}


def check(name):
    def register(fn):
        CHECKS[name] = fn
        return fn
    return register


def run(state):
    return [p for fn in CHECKS.values() for p in fn(state)]


def main(argv):
    with open(argv[1]) as f:
        found = run(json.load(f))
    print("\n".join(found))
    return 1 if found else 0


@check("REQ-0946")
def _unacted_reports(s):
    return [f"{n} reported done or blocked and was not acted on" for n in C.unacted_reports(s["reports"], s["acted"])] if "reports" in s else []


@check("REQ-0947")
def _sweep_calls(s):
    return C.sweep_call_problem(s["scout_calls"]) if "scout_calls" in s else []


@check("REQ-0948")
def _sweep_model(s):
    return C.sweep_model_problem(s["sweep_model"]) if "sweep_model" in s else []


@check("REQ-0949")
def _never_paused(s):
    return C.pause_problem(s["state_text"]) if "state_text" in s else []


@check("REQ-0950")
def _stalls_acted(s):
    return [f"{n} stalled and was not acted on" for n in C.sweep_unacted_stalls(s["stalled"], s.get("acted", []))] if "stalled" in s else []


@check("REQ-0953")
def _clean_branch_merged_or_handed(s):
    if "branches" not in s or s["now"] < s["merge_deadline"]:
        return []
    handed = set(s.get("handed_to_builder", []))
    return [f"{b['name']} is clean and neither merged nor handed to a builder with evidence by the deadline" for b in C.unmerged_clean(s["branches"], s.get("on_dev", []), s.get("evidence", [])) if b["name"] not in handed]


@check("REQ-0955")
def _summary_size(s):
    return C.sweep_size_problem(s["summary"]) if "summary" in s else []


@check("REQ-0956")
def _all_live_swept(s):
    return [f"{n} is live and was not swept" for n in C.unswept(s["live"], s.get("swept", []))] if "live" in s else []


@check("REQ-0957")
def _sweep_on_time(s):
    return ["sweep is overdue"] if "last_sweep" in s and C.sweep_overdue(s["last_sweep"], s["now"]) else []


@check("REQ-0962")
def _beat_on_time(s):
    if "beat_deadline" not in s:
        return []
    beat = s.get("beat_at")
    return [] if beat is not None and beat <= s["beat_deadline"] else ["heartbeat missed its deadline"]


@check("REQ-0963")
def _sweep_findings_acted(s):
    return [f"{n} is {st} and was not acted on" for n, st in C.sweep_actions(s["sessions"]).items() if n not in s.get("acted", [])] if "sessions" in s else []


@check("REQ-0964")
def _stall_summary_acted(s):
    if "live_sessions" not in s:
        return []
    stalled = C.stallcheck_summary(s["live_sessions"], s["now"])["stalled"]
    return [f"{n} is stalled and was not acted on" for n in C.sweep_unacted_stalls(stalled, s.get("acted", []))]
