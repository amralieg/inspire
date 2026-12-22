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
