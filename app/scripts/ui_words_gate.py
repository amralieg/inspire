#!/usr/bin/env python3
import argparse
import pathlib
import re
import sys

FRAUD = re.compile(r"""(?:>|['"`])\s*(Not a ring|Investigate|Block|Fraud ring)\s*(?:<|['"`])""")
SRC_EXT = {".js", ".jsx", ".mjs"}


def fraud_hits(text):
    return [m.group(1) for m in FRAUD.finditer(text)]


def scan(root, fn):
    out = []
    for p in sorted(pathlib.Path(root).rglob("*")):
        if p.suffix in SRC_EXT and "node_modules" not in p.parts:
            for h in fn(p.read_text(encoding="utf-8", errors="replace")):
                out.append(f"{p}: {h}")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("check", choices=["fraud"])
    ap.add_argument("root")
    a = ap.parse_args(argv)
    hits = scan(a.root, fraud_hits)
    print("\n".join(hits) or "CLEAN")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main())
