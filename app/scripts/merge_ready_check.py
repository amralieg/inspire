import json, sys


def unlanded(branches):
    return [f"{b['name']}: CI green, land it now" for b in branches if b['ci'] == 'green' and not b.get('landed')]


def main(argv):
    data = json.load(open(argv[1]))
    bad = unlanded(data['branches'])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
