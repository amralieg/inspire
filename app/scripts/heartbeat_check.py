import json, sys


def silent(coordinators):
    return [f"{c['id']}: no live heartbeat cron, recreate it" for c in coordinators if not c.get('cron_live')]


def main(argv):
    data = json.load(open(argv[1]))
    bad = silent(data['coordinators'])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
