def check(t):
    out = []
    if not t["ack_sent"]:
        out.append("GO ACK not sent")
    if not t["cron_live"]:
        out.append("beat cron not live")
    if not t["beat_logged"]:
        out.append("beat not logged")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
