import re
import sys

RUN_ID = re.compile(r"\b\d{8,}\b")


def sha(n=7):
    return rf"\b(?=[0-9a-f]*[a-f])[0-9a-f]{{{n},40}}\b"


def run_cli(violations):
    bad = [(path, num, why) for path in sys.argv[1:] for num, why in violations(open(path, encoding="utf-8", errors="replace").read())]
    print("\n".join(f"{p}:{n}: {w}" for p, n, w in bad))
    sys.exit(1 if bad else 0)
