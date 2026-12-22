import json, sys


def violations(state):
    out = []
    for b in state.get("builders", []):
        if b.get("state") in ("running", "waiting") and not b.get("run_id"):
            out.append(f"REQ-0822 builder {b.get('name')} is {b.get('state')} with no live run id; show one or close it")
    for w in state.get("walk_results", []):
        if w.get("result") != "pass" and not w.get("sent_back_to"):
            out.append(f"REQ-0824 walk {w.get('row')} is {w.get('result')} with no builder it was sent back to")
    for w in state.get("walk_results", []):
        if w.get("result") == "fail" and not w.get("fix_builder"):
            out.append(f"REQ-0828 failing walk {w.get('row')} has no fix builder dispatched")
    for b in state.get("builders", []):
        if b.get("state") == "waiting" and not b.get("waiting_on"):
            out.append(f"REQ-0829 builder {b.get('name')} is waiting without naming the build or run it waits on")
    return out


if __name__ == "__main__":
    found = violations(json.load(open(sys.argv[1])))
    print("\n".join(found))
    sys.exit(1 if found else 0)
