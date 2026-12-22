import sys


def idle_slots(builders):
    out = []
    for b in builders:
        if b["pushed"] and b["waiting_on"] in ("ci", "serverless") and b["state"] != "CLOSED":
            out.append(f"{b['name']}: idle slot, waiting on {b['waiting_on']}")
        if b["pushed"] and b["waiting_on"] and not b.get("ack"):
            out.append(f"{b['name']}: no DONE <sha> <gate run id> ack")
    return out


if __name__ == "__main__":
    import json
    bad = idle_slots(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
