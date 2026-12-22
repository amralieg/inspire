#!/usr/bin/env python3
"""SE-4 (REQ-806): scan files for leaked tokens, keys, emails and configured hosts.

Usage: python3 scripts/secret_scan.py [--host-re REGEX] [--allow-email REGEX] PATH...
Exit 0 when nothing is found, 1 when a match is found (file:line:rule printed, never the secret itself).
The scan is offline and read-only; binary files and files over 20 MB are skipped.
"""
import argparse
import os
import re
import subprocess
import sys

RULES = {
    "databricks-token": re.compile(r"\bdapi[0-9a-f]{16,}\b", re.I),
    "jwt": re.compile(r"\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]+"),
    "bearer": re.compile(r"\bBearer\s+(?!<|\$|\{|token\b|redacted)[\w.~+/=-]{16,}", re.I),
    "private-key": re.compile(r"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----"),
    "local-path": re.compile(r"(?<![\w.])/(?:home|Users)/(?!(?:user|users|runner|app|me|name|username|you|someone|example|\w*<|\$|\{)(?:/|\b))[A-Za-z][\w.-]+/"),
    "cloud-key": re.compile(r"\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}"),
}
EMAIL = re.compile(r"(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
DEFAULT_ALLOW_EMAIL = r"@(?:example\.(?:com|org|net)|b\.co|users\.noreply\.github\.com|databricks\.com)$|^(?:no-?reply)@"
SKIP_DIRS = {".git", "node_modules", "dist", "__pycache__"}
MAX_BYTES = 20_000_000


def scan_text(text, host_re=None, allow_email=DEFAULT_ALLOW_EMAIL):
    """Return [(line_number, rule)] for one text."""
    allow, host = re.compile(allow_email, re.I), re.compile(host_re, re.I) if host_re else None
    found = []
    for number, line in enumerate(text.splitlines(), 1):
        found += [(number, name) for name, rule in RULES.items() if rule.search(line)]
        found += [(number, "email") for m in EMAIL.finditer(line) if not allow.search(m.group(0))]
        if host and host.search(line):
            found.append((number, "host"))
    return found


def scan_paths(paths, host_re=None, allow_email=DEFAULT_ALLOW_EMAIL):
    hits = []
    for root in paths:
        files = [root] if os.path.isfile(root) else [os.path.join(d, f) for d, ds, fs in os.walk(root)
                                                    if not ds.sort() and not ds.__setitem__(slice(None), [x for x in ds if x not in SKIP_DIRS])
                                                    for f in sorted(fs)]
        for path in files:
            try:
                if os.path.getsize(path) > MAX_BYTES:
                    continue
                with open(path, "rb") as handle:
                    raw = handle.read()
            except OSError:
                continue
            if b"\0" in raw[:4096]:
                continue
            hits += [(path, n, rule) for n, rule in scan_text(raw.decode("utf-8", "replace"), host_re, allow_email)]
    return hits


def diff_hits(rev, host_re=None, allow_email=DEFAULT_ALLOW_EMAIL, cwd=None):
    out = subprocess.run(["git", "diff", "--unified=0", "--no-color", rev, "--"], cwd=cwd, capture_output=True, text=True, check=True).stdout
    hits, path, number = [], "", 0
    for line in out.splitlines():
        if line.startswith("+++ "):
            path = line[6:] if line.startswith("+++ b/") else ""
        elif line.startswith("@@"):
            number = int(re.search(r"\+(\d+)", line).group(1)) - 1
        elif line.startswith("+") and path:
            number += 1
            hits += [(path, number, rule) for _, rule in scan_text(line[1:], host_re, allow_email) if rule == "local-path"]
    return hits


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("paths", nargs="*")
    ap.add_argument("--diff", metavar="REV", help="scan only the lines added since REV (the gate to chain before a push)")
    ap.add_argument("--host-re", default=None, help="regex for hosts that must never appear (e.g. the workspace host)")
    ap.add_argument("--allow-email", default=DEFAULT_ALLOW_EMAIL)
    args = ap.parse_args(argv)
    if not args.paths and not args.diff:
        ap.error("give PATH... or --diff REV")
    hits = (diff_hits(args.diff, args.host_re, args.allow_email) if args.diff else []) + scan_paths(args.paths, args.host_re, args.allow_email)
    for path, number, rule in hits:
        print(f"{path}:{number}: {rule}")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main())
