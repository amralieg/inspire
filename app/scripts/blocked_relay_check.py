import json
import re
import sys

CITE = re.compile(r"(?<![\w/])(?!/)[\w./-]+\.\w+:\d+\b")
AMR = re.compile(r"amr-asks\s*#?\d+", re.IGNORECASE)
NEXT = re.compile(r"\b(next dispatch|dispatch(?:ed)?|redispatch(?:ed)?|continues?)\b\s*:?\s*\S*\d", re.IGNORECASE)


def unrouted_blocks(relays):
    return [f"{r['name']}: BLOCKED on {r['needs']} with no superseding REQ or builder" for r in relays
            if r["state"] == "BLOCKED" and not (r.get("superseded_by") or r.get("builder"))]


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if "BLOCKED" in line and not (CITE.search(line) or AMR.search(line)):
            found.append((n, "BLOCKED relay without file:line cite or amr-asks item"))
        if re.search(r"\bR\d+\b.*\bFAIL\b|\bFAIL\b.*\bR\d+\b", line) and not NEXT.search(line):
            found.append((n, "R-step FAIL relay without named next dispatch"))
    return found


def main(argv):
    bad = 0
    for path in argv:
        with open(path, encoding="utf-8") as fh:
            if path.endswith(".json"):
                lines = unrouted_blocks(json.load(fh))
                if lines:
                    print("\n".join(lines))
                    bad = 1
                continue
            for n, msg in violations(fh.read()):
                print(f"{path}:{n}: {msg}")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
