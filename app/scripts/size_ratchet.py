#!/usr/bin/env python3
"""Size ratchet (~/CLAUDE.md section 2, Code size): fails when total src lines, or any file over 2,000 lines, grows
past app/scripts/size_baseline.json. Net-negative changes pass. `--write-baseline` never raises a number without
`--approved "<note>"`."""
import argparse
import json
import pathlib
import re
import subprocess
import sys

SRC_EXT = (".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx")
# Generated or non-src paths (regex on the repo-relative path); the agent's hand-written source is app/agent/agent/inspire_lib.py.
EXCLUDE = re.compile(
    r"(^|/)(tests?|__tests__|node_modules|dist)/|(^|/)test_[^/]*\.py$|_test\.py$|\.test\.|\.min\.|^app/agent/demos/|^app/backend/notebook_bundle\.js$|^app/inspire_lib\.py$"
)
BIG = 2000
BASELINE = pathlib.Path(__file__).resolve().parent / "size_baseline.json"


def is_src(rel):
    return rel.endswith(SRC_EXT) and not EXCLUDE.search(rel)


def measure(root, files):
    total, big = 0, {}
    for rel in files:
        if not is_src(rel):
            continue
        n = (pathlib.Path(root) / rel).read_bytes().count(b"\n")
        total += n
        if n > BIG:
            big[rel] = n
    return {"total": total, "files": big}


def measure_repo(root):
    out = subprocess.run(["git", "-C", str(root), "ls-files", "-z"], capture_output=True, text=True, check=True).stdout
    return measure(root, [f for f in out.split("\0") if f and (pathlib.Path(root) / f).is_file()])


def check(current, baseline):
    bad = []
    if current["total"] > baseline["total"]:
        bad.append(f"total {current['total']} > baseline {baseline['total']}")
    for path, n in sorted(current["files"].items()):
        b = baseline["files"].get(path)
        if b is None:
            bad.append(f"{path} {n} lines: new file over 2,000")
        elif n > b:
            bad.append(f"{path} {n} > baseline {b}")
    return bad


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--write-baseline", action="store_true")
    ap.add_argument("--approved", help="note recorded when a baseline number is raised")
    args = ap.parse_args(argv)
    root = BASELINE.parents[2]
    cur = measure_repo(root)
    old = json.loads(BASELINE.read_text()) if BASELINE.exists() else None
    if not args.write_baseline:
        bad = check(cur, old)
        print("\n".join(bad) if bad else f"size ratchet ok: total {cur['total']}, {len(cur['files'])} files over {BIG}")
        return 1 if bad else 0
    raised = check(cur, old) if old and "total" in old else []
    if raised and not args.approved:
        print("refusing to raise the baseline without --approved:\n" + "\n".join(raised))
        return 1
    sha = subprocess.run(["git", "-C", str(root), "rev-parse", "--short=9", "HEAD"], capture_output=True, text=True).stdout.strip()
    br = subprocess.run(["git", "-C", str(root), "rev-parse", "--abbrev-ref", "HEAD"], capture_output=True, text=True).stdout.strip()
    new = {"measured_at": f"{sha} {br}", **cur, "reference_main": (old or {}).get("reference_main"),
           "approvals": list((old or {}).get("approvals", [])) + ([args.approved] if raised else [])}
    BASELINE.write_text(json.dumps(new, indent=2) + "\n")
    print(f"baseline written: total {cur['total']}, {len(cur['files'])} files over {BIG}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
