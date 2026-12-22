import re
import sys


def violations(tags):
    seen = {}
    for t in tags:
        m = re.match(r"^(v?\d+\.\d+\.\d+)-rc\.(\d+)$", t.strip())
        if m:
            seen.setdefault(m.group(1), []).append(t.strip())
    return [f"{v} has {len(ts)} pre-release tags ({', '.join(ts)}); publish one" for v, ts in seen.items() if len(ts) > 1]


def main(argv=None):
    found = violations(sys.stdin.read().split())
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
