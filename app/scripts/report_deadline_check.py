import argparse
import re
import sys

LINE = re.compile(r"^\s*(\d\d):(\d\d)Z\b(.*)$")


def minutes(h, m):
    return int(h) * 60 + int(m)


def violations(text, match, by, need=None):
    by_min = minutes(*by.rstrip("Z").split(":"))
    hits = []
    for line in text.splitlines():
        m = LINE.match(line)
        if m and re.search(match, m.group(3).strip(), re.IGNORECASE):
            hits.append((minutes(m.group(1), m.group(2)), m.group(3).strip()))
    on_time = [h for h in hits if h[0] <= by_min]
    if not on_time:
        return [f"no line matching {match} by {by}"]
    if need and not any(re.search(need, h[1], re.IGNORECASE) for h in on_time):
        return [f"line by {by} lacks {need}"]
    return []


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--match", required=True)
    ap.add_argument("--by", required=True)
    ap.add_argument("--need")
    a = ap.parse_args(argv)
    with open(a.file) as fh:
        found = violations(fh.read(), a.match, a.by, a.need)
    for v in found:
        print(f"{a.file}: {v}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
