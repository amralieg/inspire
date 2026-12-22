import json
import sys

KEEP = 5


def prunable(releases):
    if len(releases) <= KEEP:
        return []
    ordered = sorted(releases, key=lambda r: str(r.get("publishedAt") or r.get("createdAt") or ""), reverse=True)
    return [str(r.get("tagName")) for r in ordered[KEEP:] if not r.get("isLatest")]


def main(argv):
    with open(argv[1]) as fh:
        tags = prunable(json.load(fh))
    print(json.dumps(tags))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
