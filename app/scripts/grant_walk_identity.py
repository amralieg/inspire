#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--app prints the plan for the App's service principal (REQ-1116): its source check also needs USE CATALOG and READ METADATA.
--schema PRINCIPAL CATALOG.SCHEMA... prints the App read grants on the fixture schemas only (REQ-1156: the new App SP reads the walk fixture, not the whole catalog).
--warehouse ID PRINCIPAL prints the CAN_MANAGE grant on a SQL warehouse (REQ-1157: the new MVP App's service principal needs it before the Genie walk).
--refused PRINCIPAL CATALOG... prints the BLOCKED relay for a refused read grant (REQ-1333): one line per catalog naming it and the exact GRANT its owner runs.
Prints one GRANT statement per line (run them in a SQL editor as a catalog owner). Offline; touches nothing.
"""
import json
import sys

READ = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")
# REQ-1116: the App's source check (backend/lib/implementNeeds.js IMPLEMENT_SOURCE_NEEDS). Without READ METADATA or USE CATALOG the Build MVP wizard stops at "The App cannot read its sources yet".
APP_READ = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")


def grant_plan(principal, catalogs):
    """USE CATALOG and BROWSE on each catalog; USE SCHEMA, SELECT and READ VOLUME on it too (inherited by every schema and table)."""
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def app_grant_plan(principal, catalogs):
    return [f"GRANT {', '.join(APP_READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def schema_plan(principal, schemas):
    return [f"GRANT {', '.join(c for c in APP_READ if c != 'USE CATALOG')} ON SCHEMA `{c}`.`{x}` TO `{principal}`" for c, x in (q.split(".", 1) for q in schemas)]


def warehouse_plan(principal, warehouse_id):
    return [f"databricks api patch /api/2.0/permissions/warehouses/{warehouse_id} --json "
            + json.dumps({"access_control_list": [{"service_principal_name": principal, "permission_level": "CAN_MANAGE"}]}, separators=(",", ":"))]


def refused_relay(principal, catalogs):
    return [f"BLOCKED: the grant on catalog `{c}` was refused; a catalog owner of `{c}` runs: {g}" for c, g in zip(catalogs, grant_plan(principal, catalogs))]


def main(argv):
    app = bool(argv) and argv[0] == "--app"
    argv = argv[1:] if app else argv
    if len(argv) >= 2 and argv[0] == "--schema":
        print("\n".join(schema_plan(argv[1], argv[2:])))
        return 0
    if len(argv) >= 3 and argv[0] == "--refused":
        print("\n".join(refused_relay(argv[1], argv[2:])))
        return 1
    if len(argv) >= 3 and argv[0] == "--warehouse":
        print("\n".join(warehouse_plan(argv[2], argv[1])))
        return 0
    if len(argv) < 2:
        print(__doc__)
        return 2
    print("\n".join((app_grant_plan if app else grant_plan)(argv[0], argv[1:])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
