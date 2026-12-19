#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--app prints the plan for the App's service principal (REQ-1116): its source check also needs USE CATALOG and READ METADATA; REQ-1151: plus MANAGE, so it can give the Apps it builds read access.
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


def app_manage_plan(principal, catalogs):
    """REQ-1151: go/inspire gives the App it builds read access to each source table, and can only do that holding MANAGE or ownership
    there (inspire_lib implement_grants); with SELECT alone the lifecycle walk's Build ends 'App not published: the App could not be
    given read access to 1 source table'. MANAGE is inherited by every schema and table of the catalog."""
    return [f"GRANT MANAGE ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def main(argv):
    app = bool(argv) and argv[0] == "--app"
    argv = argv[1:] if app else argv
    if len(argv) < 2:
        print(__doc__)
        return 2
    print("\n".join((app_grant_plan(argv[0], argv[1:]) + app_manage_plan(argv[0], argv[1:]) if app else grant_plan(argv[0], argv[1:]))))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
