import os
import sys

IMPORT_CAP = 8_000_000
HEADROOM = 100_000


def over_budget(size, cap=IMPORT_CAP, headroom=HEADROOM):
    return [f"notebook {size} bytes leaves {cap - size} under the {cap} cap, below the {headroom} headroom"] if cap - size < headroom else []


def main(argv):
    flags = over_budget(os.path.getsize(argv[1])) if len(argv) > 1 else []
    print("\n".join(flags))
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
