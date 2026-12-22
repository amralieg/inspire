import sys


def triage_403(data):
    out = []
    for f in data["failures"]:
        gaps = [t for t in data["tables"] if "SELECT" not in data["persona_grants"].get(t, [])]
        out.append(f"{f['step']}: " + (f"grant gap, persona lacks SELECT on {', '.join(gaps)}" if gaps else "backend defect, file it"))
    return out


if __name__ == "__main__":
    import json
    bad = triage_403(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
