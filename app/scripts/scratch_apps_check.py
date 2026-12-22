import argparse
import sys

MAX_SCRATCH_APPS = 2


def violations(targets, allowed):
    found = [f"install target {t} is not one of the scratch Apps" for t in targets if t not in allowed]
    if len(set(allowed)) > MAX_SCRATCH_APPS:
        found.append(f"{len(set(allowed))} scratch Apps listed, at most {MAX_SCRATCH_APPS} allowed")
    return found


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--allowed", nargs="+", required=True)
    p.add_argument("--targets", nargs="+", required=True)
    a = p.parse_args(argv)
    found = violations(a.targets, a.allowed)
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
