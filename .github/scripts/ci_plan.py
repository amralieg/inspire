"""REQ-1474: decide which CI suites and how many shards a run needs.

dev pushes, v15/wip pushes and dispatches with full=true run every suite at full fan-out. Every other run (a scratch
branch dispatch, a pull request) is a merge gate: only the suites whose paths changed run, on fewer shards, so one run
holds well under the 20 concurrent-job cap of the account and does not queue behind other runs.

usage: ci_plan.py <event> <ref> <full: true|false> <changed-files-file>   (writes key=value lines to $GITHUB_OUTPUT)
"""
import json
import os
import sys

FULL = {"frontend": [1, 2, 3, 4], "frontend_unit": [1, 2, 3, 4, 5, 6], "shell": [1, 2, 3, 4], "python": list(range(10))}
GATE = {"frontend": [1, 2], "frontend_unit": [1, 2, 3], "shell": [1, 2], "python": list(range(4))}
SUITES = ("backend", "frontend", "frontend_unit", "shell", "python", "installer")

_SHELL = "app/agent/agent/app_shell/"
_SHELL_WEB = _SHELL + "web/"
_DOCS = ("reports/", "walks/", "docs/")


def is_full(event, ref, full_input):
    if full_input == "true":
        return True
    return event == "push" and (ref == "refs/heads/dev" or ref.startswith(("refs/heads/v15/", "refs/heads/wip/")))


def _suites_for(path):
    """suites a changed path can affect; an unknown path affects all of them."""
    if path.endswith(".md") or path.startswith(_DOCS):
        return set()
    if path.startswith(".github/"):
        return set(SUITES)
    if path.startswith(("app/backend/", "app/frontend/")):
        return {"backend", "frontend", "frontend_unit"}
    if path.startswith(_SHELL_WEB):
        return {"shell", "python"}  # the web bundle is embedded and checked by the python embed tests
    if path.startswith("app/agent/"):
        return {"python", "installer"} | ({"shell"} if path.startswith(_SHELL) else set())
    if path.startswith(("app/installer/", "app/scripts/")) or path == "inspire_installer.py":
        return {"python", "installer"} | ({"backend"} if path.endswith((".js", ".mjs")) else set())
    return set(SUITES)


def plan(event, ref, full_input, changed):
    full = is_full(event, ref, full_input)
    shards = FULL if full else GATE
    run = set(SUITES) if full else set().union(*(_suites_for(p) for p in changed)) if changed else set(SUITES)
    out = {"full": str(full).lower(), "python_count": str(len(shards["python"]))}
    for s in SUITES:
        out[s] = str(s in run).lower()
    for k, v in shards.items():
        out[k + "_shards"] = json.dumps(v)
    return out


def main(argv):
    event, ref, full_input, changed_file = argv[1:5]
    changed = [l.strip() for l in open(changed_file) if l.strip()]
    out = plan(event, ref, full_input, changed)
    lines = [f"{k}={v}" for k, v in out.items()]
    print("\n".join(lines))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as fh:
            fh.write("\n".join(lines) + "\n")


if __name__ == "__main__":
    main(sys.argv)
