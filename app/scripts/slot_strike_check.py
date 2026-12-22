import sys


CAP = 14
IDLE_LIMIT_MIN = 15


def strikes(data):
    out = []
    if len(data["sessions"]) < CAP:
        out.append(f"{len(data['sessions'])} of {CAP} live")
    out += [f"{s['name']}: idle {s['idle_min']} min, close it" for s in data["sessions"] if s["idle_min"] > IDLE_LIMIT_MIN]
    if not data.get("w03_pass_run"):
        out.append("no W03 PASS run id posted")
    return out


if __name__ == "__main__":
    import json
    bad = strikes(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
