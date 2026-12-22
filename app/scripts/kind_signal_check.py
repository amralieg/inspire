import json
import pathlib
import sys

APP = pathlib.Path(__file__).resolve().parents[1]
DEMO = APP / "dbx_generate_demo_data.py"
KINDS = APP / "agent" / "agent" / "app_shell" / "kinds.json"


def kinds_without_signal(labels, checks):
    return sorted(set(labels) - set(checks))


def planted_checks(demo=DEMO):
    cell = next(c for c in demo.read_text().split("# COMMAND ----------") if "def _kind_signal_frames(" in c)
    ns = {}
    exec(compile(cell, str(demo), "exec"), ns)
    return ns["_kind_signal_checks"](ns["_kind_signal_frames"]())


def problems(kinds=KINDS, checks=None, demo=DEMO):
    labels = [k["label"] for k in json.loads(pathlib.Path(kinds).read_text())["kinds"]]
    checks = planted_checks(demo) if checks is None else checks
    missing = [f"kind {m} has no planted demo signal" for m in kinds_without_signal(labels, checks)]
    failing = [f"kind {n} planted signal fails its check" for n, r in checks.items() if not r.get("ok")]
    return missing + failing


if __name__ == "__main__":
    found = problems()
    print("\n".join(found))
    sys.exit(1 if found else 0)
