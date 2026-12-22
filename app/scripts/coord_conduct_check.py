import json, sys


def violations(state):
    out = []
    for b in state.get("builders", []):
        if b.get("state") in ("running", "waiting") and not b.get("run_id"):
            out.append(f"REQ-0822 builder {b.get('name')} is {b.get('state')} with no live run id; show one or close it")
    return out


if __name__ == "__main__":
    found = violations(json.load(open(sys.argv[1])))
    print("\n".join(found))
    sys.exit(1 if found else 0)
