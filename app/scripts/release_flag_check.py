import json
import re
import subprocess
import sys

RC_TAG = re.compile(r"-rc\.\d+$")


def release_flags(release):
    tag = str(release.get("tagName") or release.get("tag_name") or "")
    if not RC_TAG.search(tag):
        return []
    found = []
    if not release.get("isPrerelease", release.get("prerelease")):
        found.append(f"{tag} is not marked pre-release")
    if release.get("isLatest", release.get("latest")):
        found.append(f"{tag} is marked latest")
    return found


def main():
    out = subprocess.run(["gh", "release", "list", "--json", "tagName,isPrerelease,isLatest"],
                         capture_output=True, text=True, check=True).stdout
    flags = [f for r in json.loads(out) for f in release_flags(r)]
    print("\n".join(flags) or "ok")
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main())
