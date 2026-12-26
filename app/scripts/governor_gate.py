#!/usr/bin/env python3
import argparse
import subprocess
import sys

READ_ONLY = {"grep", "glob", "read", "ls", "list", "status", "log", "summarise", "census"}
SCRATCH_PREFIX = "my-"


def route_lookups(kinds):
    n = sum(1 for k in kinds if k.lower() in READ_ONLY)
    return "scout" if n >= 3 else "inline"


def not_merged(shas, ref, cwd="."):
    out = []
    for s in shas:
        r = subprocess.run(["git", "merge-base", "--is-ancestor", s, ref], cwd=cwd, capture_output=True)
        if r.returncode != 0:
            out.append(s)
    return out


def not_on_remote(shas, remote, branch, cwd="."):
    r = subprocess.run(["git", "ls-remote", remote, "refs/heads/" + branch], cwd=cwd, capture_output=True, text=True)
    tip = r.stdout.split()[0] if r.returncode == 0 and r.stdout.strip() else ""
    if not tip:
        return list(shas)
    return not_merged(shas, tip, cwd)


def done_features(ledger_text):
    n = 0
    for line in ledger_text.splitlines():
        c = [x.strip() for x in line.split("|")]
        if len(c) > 6 and c[1].startswith("REQ-") and c[4] == "DONE" and "issue" not in c[-4:]:
            n += 1
    return n


def compare_target_ok(profile):
    return profile.startswith(SCRATCH_PREFIX)


def main(argv=None):
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("route")
    a.add_argument("kinds", nargs="+")
    m = sub.add_parser("merged")
    m.add_argument("--ref", default="HEAD")
    m.add_argument("--remote")
    m.add_argument("--branch")
    m.add_argument("shas", nargs="+")
    d = sub.add_parser("done")
    d.add_argument("--ledger", required=True)
    d.add_argument("--min", type=int, default=1)
    t = sub.add_parser("compare-target")
    t.add_argument("profile")
    args = p.parse_args(argv)
    if args.cmd == "route":
        print(route_lookups(args.kinds))
        return 0
    if args.cmd == "merged":
        bad = not_merged(args.shas, args.ref)
        if args.remote:
            bad += [s for s in not_on_remote(args.shas, args.remote, args.branch or args.ref) if s not in bad]
        print("\n".join("NOT MERGED " + s for s in bad) or "ALL MERGED")
        return 1 if bad else 0
    if args.cmd == "done":
        n = done_features(open(args.ledger, encoding="utf-8").read())
        print(f"DONE features: {n}")
        return 0 if n >= args.min else 1
    ok = compare_target_ok(args.profile)
    print("OK" if ok else "NOT SCRATCH")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
