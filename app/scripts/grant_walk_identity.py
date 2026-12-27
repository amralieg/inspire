#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--schema PRINCIPAL CATALOG.SCHEMA (REQ-1103) grants only that scratch schema.
--app prints the plan for the App's service principal (REQ-1116): its source check also needs USE CATALOG and READ METADATA.
--have PRIV[,PRIV...] (REQ-1407) lists the privileges the signed-in user holds; when a needed one is missing it prints the fixture fault and exits 1, so a walk red from a missing privilege is named a fixture fault, not a product failure.
Prints one GRANT statement per line (run them in a SQL editor as a catalog owner). Offline; touches nothing.
"""
import sys

READ = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")
# REQ-1116: the App's source check (backend/lib/implementNeeds.js IMPLEMENT_SOURCE_NEEDS). Without READ METADATA or USE CATALOG the Build MVP wizard stops at "The App cannot read its sources yet".
APP_READ = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")


def grant_plan(principal, catalogs):
    """USE CATALOG and BROWSE on each catalog; USE SCHEMA, SELECT and READ VOLUME on it too (inherited by every schema and table)."""
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def schema_grant_plan(principal, catalog, schema):
    """REQ-1103: a walk identity reads only its own scratch schema, never every table of the catalog."""
    return [f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{principal}`",
            f"GRANT USE SCHEMA, SELECT, READ VOLUME ON SCHEMA `{catalog}`.`{schema}` TO `{principal}`"]


def app_grant_plan(principal, catalogs):
    return [f"GRANT {', '.join(APP_READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def main(argv):
    if argv[:1] == ["--have"] and len(argv) > 1:
        from walk_policy import fixture_fault
        held = {p.strip().upper() for p in argv[1].split(",")}
        fault = fixture_fault([p for p in READ if p not in held])
        print(fault or "fixture ok")
        return 1 if fault else 0
    if argv[:1] == ["--schema"] and len(argv) == 3 and argv[2].count(".") == 1:
        print("\n".join(schema_grant_plan(argv[1], *argv[2].split("."))))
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
