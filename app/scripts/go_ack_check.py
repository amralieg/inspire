import sys


def go_unacked(data):
    out = []
    if not data.get("ack_at") or data["ack_at"] < data["go_at"]:
        out.append("no GO ACK after GO")
    if not data.get("owns"):
        out.append("GO ACK does not state what the coordinator owns")
    if not data.get("previous_idle"):
        out.append("previous coordinator not confirmed idle")
    return out


if __name__ == "__main__":
    import json
    bad = go_unacked(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
