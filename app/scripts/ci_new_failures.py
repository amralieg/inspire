import sys


def new_failures(baseline, current):
    known = set(baseline)
    return sorted(set(current) - known)


if __name__ == "__main__":
    read = lambda p: [l.strip() for l in open(p) if l.strip()]
    found = new_failures(read(sys.argv[1]), read(sys.argv[2]))
    print("\n".join(found))
    print(f"NEW: {len(found)}")
    sys.exit(1 if found else 0)
