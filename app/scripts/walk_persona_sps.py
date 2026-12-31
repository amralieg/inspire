#!/usr/bin/env python3
"""REQ-758: print the numbered steps and exact `databricks` CLI commands that create the least-privilege test service principals for the 4-persona walk.

Usage: python3 scripts/walk_persona_sps.py PROFILE CATALOG WAREHOUSE_ID [SOURCE_CATALOG...]
Offline; touches nothing. Run each printed command yourself (own code block, `!` prefix in a session).
Personas (REQ-597: the person who installs, starts a run, creates the App and creates the job may be one person or four):
  installer, run-starter, app-creator, job-creator. Each gets only what its step needs; none gets workspace admin.
"""
import sys

# persona -> (workspace entitlements, install-catalog privileges, source-catalog privileges, warehouse level)
PERSONAS = {
    "installer": (("workspace-access",), ("USE CATALOG", "CREATE SCHEMA"), (), None),
    "run-starter": (("workspace-access", "databricks-sql-access"), ("USE CATALOG", "USE SCHEMA", "SELECT"), ("USE CATALOG", "USE SCHEMA", "SELECT"), "CAN_USE"),
    "app-creator": (("workspace-access",), ("USE CATALOG", "USE SCHEMA", "SELECT"), (), None),
    "job-creator": (("workspace-access", "databricks-sql-access"), ("USE CATALOG", "USE SCHEMA", "SELECT", "MODIFY"), (), "CAN_USE"),
}


APP = "'\"$APP_ID\"'"  # closes the single-quoted JSON, lets the shell expand $APP_ID, reopens it


def sql(profile, warehouse, stmt):
    """One SQL statement through the statements API (the CLI has no stable `sql query`); the JSON is single-quoted so backticks stay literal."""
    return f"databricks api post /api/2.0/sql/statements --profile {profile} --json '" + '{"warehouse_id":"%s","wait_timeout":"30s","statement":"%s"}' % (warehouse, stmt) + "'"


def name(persona):
    return f"inspire-walk-{persona}"


def plan(profile, catalog, warehouse, sources=()):
    """Return [(step title, [command, ...])]. Entitlements and warehouse use the SP's id, read from the create output."""
    p = f"--profile {profile}"
    steps = [("Confirm the profile signs in as a workspace admin", [f"databricks auth describe {p}"])]
    for i, (persona, (ents, cat, src, wh)) in enumerate(PERSONAS.items(), 2):
        n = name(persona)
        cmds = [
            f"SP_ID=$(databricks service-principals create --display-name {n} {p} -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)[\"id\"])')",
            "databricks service-principals patch $SP_ID " + p + " --json '" + '{"Operations":[' + ",".join(
                '{"op":"add","path":"entitlements","value":[{"value":"%s"}]}' % e for e in ents) + "]}'",
            f"APP_ID=$(databricks service-principals get $SP_ID {p} -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)[\"applicationId\"])')",
            f"databricks service-principal-secrets-proxy create $SP_ID {p}   # prints the OAuth secret once; store it in the walk secret scope",
            sql(profile, warehouse, f"GRANT {', '.join(cat)} ON CATALOG `{catalog}` TO `{APP}`"),
        ]
        cmds += [sql(profile, warehouse, f"GRANT {', '.join(src)} ON CATALOG `{c}` TO `{APP}`") for c in sources if src]
        if wh:
            cmds.append(f"databricks warehouses set-permissions {warehouse} {p} --json '" + '{"access_control_list":[{"service_principal_name":"%s","permission_level":"%s"}]}' % (APP, wh) + "'")
        steps.append((f"Create {n} ({persona})", cmds))
    steps.append(("Verify: each SP exists and has only the entitlements above", [f"databricks service-principals list {p} --filter 'displayName sw inspire-walk-' -o json"]))
    return steps


def render(profile, catalog, warehouse, sources=()):
    out = []
    for i, (title, cmds) in enumerate(plan(profile, catalog, warehouse, sources), 1):
        out.append(f"Step {i}: {title}")
        out += [f"  ! {c}" for c in cmds]
    return "\n".join(out)


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    print(render(argv[0], argv[1], argv[2], argv[3:]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
