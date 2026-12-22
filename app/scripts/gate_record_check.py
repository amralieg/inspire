import json, sys

FIELDS = ("sha", "start", "end", "exit")
MEASURED_MIN = 72


def problems(record):
    out = [f"missing {f}" for f in FIELDS if record.get(f) in (None, "")]
    budget = record.get("budget_min")
    if not isinstance(budget, (int, float)) or budget <= MEASURED_MIN:
        out.append(f"budget_min must exceed the measured {MEASURED_MIN} min")
    return out


def main(argv):
    bad = problems(json.load(open(argv[1])))
    for b in bad:
        print(f"{argv[1]}: {b}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
