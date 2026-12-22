import sys


def handoff_mismatch(data):
    sent, got = data["sent"], data["received"]
    out = [f"{k}: sent {sent[k]}, received {got.get(k)}" for k in sent if got.get(k) != sent[k]]
    if not data.get("received_reply"):
        out.append("no RECEIVED reply")
    return out


if __name__ == "__main__":
    import json
    bad = handoff_mismatch(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
