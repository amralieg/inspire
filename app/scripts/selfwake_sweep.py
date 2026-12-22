import sys


def bad_sweep(sweep):
    out = []
    if sweep.get("agent") != "scout" or sweep.get("model") != "haiku":
        out.append("sweep was not one Haiku scout call")
    out += [f"{a['builder']}: paused" for a in sweep.get("actions", []) if a["kind"] == "pause"]
    return out


if __name__ == "__main__":
    import json
    bad = bad_sweep(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
