import argparse
import re
import sys

KINDS = re.compile(r'^#\s*(DENIED:\s*".+"|DESTRUCTIVE:\s*\S+|OUTWARD:\s*\S+)', re.M)


def violations(text):
    blocks = re.split(r'(?m)^(?=#\s*STEP\b)', text)
    found = []
    for block in blocks:
        head = re.match(r'#\s*STEP\s*(\S*)', block)
        if head and not KINDS.search(block):
            found.append(f"step {head.group(1) or '?'} has no quoted permission denial and is not destructive or outward-facing")
    return found


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("file")
    a = p.parse_args(argv)
    found = violations(open(a.file).read())
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
