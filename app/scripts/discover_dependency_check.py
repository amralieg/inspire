import sys


def no_discover_run(walks):
    return [f"{w['name']}: needs a finished Discover session, none recorded" for w in walks
            if w["needs_discover"] and not w.get("discover_run")]


if __name__ == "__main__":
    import json
    bad = no_discover_run(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
