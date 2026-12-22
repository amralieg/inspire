import sys


def refill_problems(data):
    out = []
    if not data["refills"] or data["refills"][0] != data["first"]:
        out.append(f"{data['first']} was not refilled first")
    out += [f"watcher lacks run id {r}" for r in data["run_ids"] if r not in set(data["watcher_runs"])]
    return out


if __name__ == "__main__":
    import json
    bad = refill_problems(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
