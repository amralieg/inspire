#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--tables PRINCIPAL CAT.SCHEMA.TABLE... prints BROWSE, USE SCHEMA and SELECT on just those tables (REQ-1135, REQ-1142, REQ-1149).
--app prints the plan for the App's service principal (REQ-1116): its source check also needs USE CATALOG and READ METADATA.
Prints one GRANT statement per line (run them in a SQL editor as a catalog owner). Offline; touches nothing.
"""
import sys

READ = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")
# REQ-1116: the App's source check (backend/lib/implementNeeds.js IMPLEMENT_SOURCE_NEEDS). Without READ METADATA or USE CATALOG the Build MVP wizard stops at "The App cannot read its sources yet".
APP_READ = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")


def grant_plan(principal, catalogs):
    """USE CATALOG and BROWSE on each catalog; USE SCHEMA, SELECT and READ VOLUME on it too (inherited by every schema and table)."""
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def app_grant_plan(principal, catalogs):
    return [f"GRANT {', '.join(APP_READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def table_grant_plan(principal, tables):
    plan = []
    for t in tables:
        catalog, schema, _ = t.split(".", 2)
        for stmt in (
            f"GRANT USE CATALOG, BROWSE ON CATALOG `{catalog}` TO `{principal}`",
            f"GRANT USE SCHEMA ON SCHEMA `{catalog}`.`{schema}` TO `{principal}`",
            f"GRANT SELECT ON TABLE `{catalog}`.`{schema}`.`{t.split('.', 2)[2]}` TO `{principal}`",
        ):
            if stmt not in plan:
                plan.append(stmt)
    return plan


def main(argv):
    if argv and argv[0] == "--tables":
        if len(argv) < 3 or any(t.count(".") != 2 for t in argv[2:]):
            print(__doc__)
            return 2
        print("\n".join(table_grant_plan(argv[1], argv[2:])))
        return 0
    app = bool(argv) and argv[0] == "--app"
    argv = argv[1:] if app else argv
    if len(argv) < 2:
        print(__doc__)
        return 2
    print("\n".join((app_grant_plan if app else grant_plan)(argv[0], argv[1:])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
