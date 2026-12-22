import re
import sys

LIVE_FLOOR = 14


def live_sessions(count, floor=LIVE_FLOOR):
    return [f"live sessions {count} below the required {floor}"] if count < floor else []


def main(argv):
    flags = live_sessions(int(argv[1])) if len(argv) > 1 else []
    print("\n".join(flags))
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
