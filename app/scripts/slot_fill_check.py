import sys


def fill_shortfall(data):
    started = [s for s in data["starts"] if s <= data["deadline"]]
    out = [f"{data['need'] - len(started)} of {data['need']} slots not filled by {data['deadline']}"] if len(started) < data["need"] else []
    if not data.get("eta_posted"):
        out.append("committed RC ETA not posted")
    return out


if __name__ == "__main__":
    import json
    bad = fill_shortfall(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
