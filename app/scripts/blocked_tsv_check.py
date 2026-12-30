import re
import sys

CITE = re.compile(r"^(?!/)[\w./-]+\.\w+:\d+$")
AMR = re.compile(r"amr-asks\s*#?\d+", re.IGNORECASE)
OWNER = re.compile(r"\b(owner|decided|decision)\b", re.IGNORECASE)


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        f = [c.strip() for c in line.split("\t")]
        if len(f) < 2 or not f[1].startswith("BLOCKED"):
            continue
        f += [""] * (5 - len(f))
        reason = f[4]
        if f[1] == "BLOCKED-AMR":
            ok = AMR.search(reason) and OWNER.search(reason)
        else:
            ok = reason and CITE.match(f[3])
        if not ok:
            found.append((n, f[0]))
    return found


def main(argv):
    bad = 0
    for path in argv:
        with open(path) as fh:
            for n, rid in violations(fh.read()):
                print(f"{path}:{n}: {rid} BLOCKED without cited reason and file:line or owner decision and amr-asks item")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
