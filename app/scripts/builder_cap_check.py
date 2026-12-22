import re
import sys

FIELD = re.compile(r"(builders|spawn|burn|ceiling)=\$?(\d+(?:\.\d+)?)")
MAX_BUILDERS = 6
NEAR = 0.9


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        f = {k: float(v) for k, v in FIELD.findall(line)}
        if {"builders", "spawn", "burn", "ceiling"} <= f.keys():
            if f["builders"] + f["spawn"] > MAX_BUILDERS and f["burn"] >= NEAR * f["ceiling"]:
                found.append((n, f"builder {int(f['builders'] + f['spawn'])} spawned at burn ${f['burn']:g}/h of ${f['ceiling']:g}/h"))
    return found


def main(argv):
    bad = 0
    for path in argv:
        with open(path) as fh:
            for n, msg in violations(fh.read()):
                print(f"{path}:{n}: {msg}")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
