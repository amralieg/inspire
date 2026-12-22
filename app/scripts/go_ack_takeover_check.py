def check(t):
    out = []
    if not t["ack_sent"]:
        out.append("GO ACK not sent")
    for k in ("builders", "watchers", "heartbeat", "refill"):
        if k not in t["took_over"]:
            out.append(f"{k} not taken over")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
