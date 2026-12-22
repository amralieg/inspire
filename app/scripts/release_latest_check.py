import json
import subprocess
import sys


def latest_flags(releases):
    live = [r for r in releases if not r.get("isDraft", r.get("draft"))]
    if not live:
        return []
    marked = [str(r.get("tagName") or r.get("tag_name")) for r in live if r.get("isLatest", r.get("latest"))]
    newest = str(max(live, key=lambda r: r.get("publishedAt") or r.get("published_at") or "").get("tagName") or "")
    if len(marked) != 1:
        return [f"{len(marked)} releases marked latest, expected exactly 1: {', '.join(marked) or 'none'}"]
    if marked[0] != newest:
        return [f"{marked[0]} is marked latest but {newest} is the newest release"]
    return []


def main(argv):
    if len(argv) > 1:
        with open(argv[1]) as f:
            releases = json.load(f)
    else:
        releases = json.loads(subprocess.run(
            ["gh", "release", "list", "--json", "tagName,isDraft,isLatest,publishedAt"],
            capture_output=True, text=True, check=True).stdout)
    flags = latest_flags(releases)
    print("\n".join(flags) or "ok")
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
