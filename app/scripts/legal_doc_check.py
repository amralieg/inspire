#!/usr/bin/env python3
import argparse
import re
import sys

REPO = "github.com/databricks-industry-solutions/inspire-ai"
REQUIRED = [
    (r"databricks\s+perimeter", "AI use only inside the Databricks perimeter"),
    (r"initially\s+20\b", "licence for initially 20 clients"),
    (re.escape(REPO), "the repository link"),
    (r"defects?[^.]*\brepo(?:sitory)?\s+issues?", "defects as repository issues"),
]
FORBIDDEN = [
    (r"customer\s+list", "a customer list"),
    (r"data\s+(?:versus|vs\.?)\s+metadata|distinction\s+between\s+data\s+and\s+metadata", "a data versus metadata distinction"),
]


def problems(text, competitors=()):
    low = text.lower()
    out = ["missing: " + why for pat, why in REQUIRED if not re.search(pat, low)]
    out += ["contains " + why for pat, why in FORBIDDEN if re.search(pat, low)]
    out += ["names competitor %s" % c for c in competitors if c.strip() and re.search(r"\b%s\b" % re.escape(c.strip().lower()), low)]
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("doc")
    ap.add_argument("--competitors", help="file with one competitor name per line")
    a = ap.parse_args(argv)
    names = open(a.competitors).read().splitlines() if a.competitors else []
    found = problems(open(a.doc).read(), names)
    for line in found:
        print("LEGAL: " + line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
