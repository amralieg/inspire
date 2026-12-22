import sys


def eta_problems(data):
    sent = [p for p in data["posts"] if p.get("committed") and p.get("eta")]
    if not sent:
        return ["no committed RC ETA sent"]
    return [] if min(p["at"] for p in sent) <= data["deadline"] else [f"committed ETA sent after {data['deadline']}"]


if __name__ == "__main__":
    import json
    bad = eta_problems(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
