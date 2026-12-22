import argparse, json, sys

KEEP_LIMIT = 5


def prune_plan(releases, limit=KEEP_LIMIT):
    if len(releases) <= limit:
        return []
    older = sorted((r for r in releases if not r.get("latest")), key=lambda r: r["created"])
    return [r["tag"] for r in older[: len(releases) - limit]]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("releases_json")
    args = ap.parse_args(argv)
    print("\n".join(prune_plan(json.load(open(args.releases_json)))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
