import csv
import sys
from collections import Counter

SEVERITIES = ("Critical", "High", "Medium", "Low", "Very Low")


def issue_counts(rows):
    out = Counter()
    for row in rows:
        if (row.get("class") or "").strip().lower() != "issue":
            continue
        sev = (row.get("severity") or "").strip().lower()
        for name in SEVERITIES:
            if name.lower() == sev:
                out[name] += 1
    return {name: out[name] for name in SEVERITIES}


if __name__ == "__main__":
    with open(sys.argv[1], newline="") as fh:
        print(issue_counts(csv.DictReader(fh, delimiter="\t")))
