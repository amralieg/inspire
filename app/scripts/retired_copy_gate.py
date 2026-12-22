#!/usr/bin/env python3
import sys
from pathlib import Path

RETIRED = ("Refine its score", "Genie Code")
LEGACY_KEYS = ("'Genie Code'", "Has Genie Code", "Genie Code Instructions", "LEGACY_JOB_NAME")
SUFFIXES = {".js", ".jsx", ".mjs", ".py", ".json", ".css"}
SKIP = {"node_modules", "dist", "test", "tests", "live_walk", "walks", "docs"}


def retired_hits(root, phrases=RETIRED):
    hits = []
    for p in Path(root).rglob("*"):
        if p.name == Path(__file__).name or p.suffix not in SUFFIXES or SKIP & set(p.parts) or not p.is_file():
            continue
        for n, line in enumerate(p.read_text(errors="ignore").splitlines(), 1):
            if any(k in line for k in LEGACY_KEYS):
                continue
            hits += [f"{p}:{n}:{ph}" for ph in phrases if ph in line]
    return hits


if __name__ == "__main__":
    found = retired_hits(sys.argv[1] if len(sys.argv) > 1 else "app")
    print("\n".join(found))
    sys.exit(1 if found else 0)
