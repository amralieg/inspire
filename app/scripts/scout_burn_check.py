from burn_gate import CAP
from lookup_router import BATCH_MIN


def check(data):
    if data["burn_per_hour"] <= CAP:
        return []
    return [f"{b['id']}: {b['lookups']} lookups ran inline while burn is over the ceiling" for b in data["batches"]
            if b["lookups"] >= BATCH_MIN and b["via"] != "scout"]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
