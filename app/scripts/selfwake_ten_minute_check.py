def check(events):
    return [f"{e['id']}: {e['kind']} at {e['at']} acted {e.get('acted_at') or 'never'}, past 10 minutes" for e in events
            if e["kind"] in ("DONE", "BLOCKED", "STALL") and (not e.get("acted_at") or e["acted_at"] > e["due_at"])]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
