import json, sys


def unclosed(builders):
    return [f"{b['id']}: {b['state']} but still open, close it" for b in builders if b['state'] in ('DONE', 'BLOCKED', 'WAITING') and not b.get('closed')]


def main(argv):
    data = json.load(open(argv[1]))
    bad = unclosed(data['builders'])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
