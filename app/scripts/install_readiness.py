import sys

REQUIRED = ("installer", "app_zip", "assets_tar", "manifest")


def blockers(release):
    out = [f"{name} missing" for name in REQUIRED if name not in release.get("files", {})]
    out += [f"{name} has no sha256" for name, entry in release.get("files", {}).items() if not entry.get("sha256")]
    if release.get("prerelease") is not True and not release.get("tag"):
        out.append("no release tag")
    return out


if __name__ == "__main__":
    import json
    bad = blockers(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "READY")
    sys.exit(1 if bad else 0)
