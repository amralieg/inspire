#!/usr/bin/env python3
"""REQ-758: create the least-privilege service principals for the 4-persona walk (REQ-597), so none is made by hand.

Usage: python3 scripts/create_walk_personas.py PROFILE TAG [--apply]
Without --apply it prints one `databricks service-principals create` command per persona (touches nothing).
With --apply it creates the ones that do not exist yet (idempotent by display name) and prints a JSON list of role, id, applicationId.
Personas: installer (installs the App), starter (starts runs), viewer (opens the App only), outsider (no entitlement: must be refused).
None holds allow-cluster-create. Grant each its App permission (CAN_USE for starter and viewer, CAN_MANAGE for installer) and
catalog reads with scripts/grant_walk_identity.py.
"""
import json
import subprocess
import sys

PERSONAS = [
    {"role": "installer", "entitlements": ["workspace-access", "databricks-sql-access"]},
    {"role": "starter", "entitlements": ["workspace-access", "databricks-sql-access"]},
    {"role": "viewer", "entitlements": ["workspace-access"]},
    {"role": "outsider", "entitlements": []},
]


def name_of(tag, role):
    return f"inspire-walk-{tag}-{role}"


def body(tag, p):
    return {"displayName": name_of(tag, p["role"]), "active": True, "entitlements": [{"value": e} for e in p["entitlements"]]}


def plan(profile, tag):
    return [f"databricks service-principals create --profile {profile} --json '{json.dumps(body(tag, p))}'" for p in PERSONAS]


def _cli(profile):
    def run(args):
        return subprocess.run(["databricks", *args, "--profile", profile], check=True, capture_output=True, text=True).stdout
    return run


def apply(profile, tag, existing, run=None):
    run = run or _cli(profile)
    have = {s.get("displayName"): s for s in existing}
    out = []
    for p in PERSONAS:
        sp = have.get(name_of(tag, p["role"]))
        created = sp is None
        if created:
            sp = json.loads(run(["service-principals", "create", "--json", json.dumps(body(tag, p)), "-o", "json"]))
        out.append({"role": p["role"], "id": sp.get("id"), "applicationId": sp.get("applicationId"), "created": created})
    return out


def main(argv):
    flags = [a for a in argv if a.startswith("--")]
    argv = [a for a in argv if not a.startswith("--")]
    if len(argv) < 2:
        print(__doc__)
        return 2
    profile, tag = argv[0], argv[1]
    if "--apply" not in flags:
        print("\n".join(plan(profile, tag)))
        return 0
    existing = json.loads(_cli(profile)(["service-principals", "list", "-o", "json"]) or "[]")
    print(json.dumps(apply(profile, tag, existing), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
