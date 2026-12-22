import json
import subprocess
import sys

KEEP = 5


def prunable(releases, keep=KEEP):
    if len(releases) <= keep:
        return []
    older = sorted((r for r in releases if not r.get("isLatest")), key=lambda r: r["createdAt"])
    return [r["tagName"] for r in older[: len(releases) - keep]]


def listed():
    out = subprocess.run(["gh", "release", "list", "--limit", "200", "--json", "tagName,createdAt,isLatest"], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


if __name__ == "__main__":
    print("\n".join(prunable(listed())))
