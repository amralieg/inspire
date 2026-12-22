#!/usr/bin/env python3
import pathlib
import re
import sys

RAW_ID = re.compile(r"`[^`]*\$\{[^}]*(?:recordId|record_id|rawId|row\.id)[^}]*\}[^`]*`")
SENTENCE = re.compile(r"[A-Za-z]{2,} [A-Za-z]{2,}")


def raw_id_hits(text):
    return [m.group(0) for m in RAW_ID.finditer(text) if SENTENCE.search(m.group(0)) and "/api/" not in m.group(0)]


def scan(root):
    out = []
    for p in sorted(pathlib.Path(root).rglob("*")):
        if p.suffix in {".js", ".jsx", ".mjs"} and "node_modules" not in p.parts:
            out += [f"{p}: {h}" for h in raw_id_hits(p.read_text(encoding="utf-8", errors="replace"))]
    return out


def main(argv=None):
    hits = scan((argv or sys.argv[1:])[0])
    print("\n".join(hits) or "CLEAN")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main())
