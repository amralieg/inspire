def check(h):
    return [f"{h['id']}: handshake RECEIVED at {h['received_at']}, GO not sent"
            for _ in [0] if h["received"] and not h.get("go_sent_at")]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
