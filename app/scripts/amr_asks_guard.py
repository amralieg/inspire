#!/usr/bin/env python3
import re
import sys

UUID = re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.I)
CATALOG = re.compile(r"\bcatalog\s+[`'\"]?([A-Za-z_][\w-]*)[`'\"]?", re.I)
FILLER = {"the", "a", "an", "your", "this", "that", "it", "is", "was", "not", "no", "name", "found", "of", "for", "to", "or", "and", "grants", "grant", "owner", "access", "permission", "permissions"}
PRINCIPAL_CHECK = re.compile(r"\b(?:service-principals|principal exists|check(?:ed)? the principal|get-service-principal|principal checked)\b", re.I)


def violations(text):
    found = []
    for num, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith("#") or not re.search(r"\bgrant\b", line, re.I) or not re.search(r"\bcatalog\b", line, re.I):
            continue
        names = [m.group(1) for m in CATALOG.finditer(line) if m.group(1).lower() not in FILLER]
        if not names:
            found.append((num, "grant ask names no exact catalog"))
        if not UUID.search(line):
            found.append((num, "grant ask names no service principal application id"))
        if not PRINCIPAL_CHECK.search(text):
            found.append((num, "no principal check before the grant"))
    return found


if __name__ == "__main__":
    bad = [(path, num, why) for path in sys.argv[1:] for num, why in violations(open(path, encoding="utf-8", errors="replace").read())]
    print("\n".join(f"{p}:{n}: {w}" for p, n, w in bad))
    sys.exit(1 if bad else 0)
