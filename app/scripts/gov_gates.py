import json
import sys


def classify_ci(failed_checks, drift_checks, flake_checks):
    if not failed_checks:
        return "CLEAN"
    if set(failed_checks) & set(drift_checks):
        return "REAL"
    if set(failed_checks) <= set(flake_checks):
        return "FLAKE"
    return "REAL"


def rebase_missing(done):
    return [s for s in ("ci", "review", "merge", "walk") if s not in done]


def main(argv=None):
    args = argv if argv is not None else sys.argv[1:]
    data = json.load(open(args[0])) if args else json.load(sys.stdin)
    out = []
    if "failed_checks" in data:
        out.append("ci: " + classify_ci(data["failed_checks"], data.get("drift_checks", []), data.get("flake_checks", [])))
    if "done" in data:
        out.append("rebase missing: " + (", ".join(rebase_missing(data["done"])) or "none"))
    print("\n".join(out))
    return 1 if "ci: REAL" in out else 0


if __name__ == "__main__":
    sys.exit(main())
