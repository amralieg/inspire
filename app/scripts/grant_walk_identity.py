#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--app prints the plan for the App's service principal (REQ-1116): its source check also needs USE CATALOG and READ METADATA; REQ-1151: a SCHEMA argument (catalog.schema) also prints the `account users` read grant that lets the Apps it builds read that schema, because the App must hold NO write privilege on a source (SEC-01, so never MANAGE).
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


def app_shared_read_plan(principal, schemas):
    """REQ-1151: the Apps go/inspire builds need read access to each source table. go/inspire can grant it only holding MANAGE or
    ownership (inspire_lib implement_grants), but the run guard refuses an App holding any write privilege on a source (SEC-01), so MANAGE is
    never the answer. Access held by `account users` counts as held (implement_grants), so the fixture owner grants the read set there."""
    out = []
    for sch in schemas:
        cat = sch.split(".")[0]
        out += [f"GRANT USE CATALOG ON CATALOG `{cat}` TO `account users`",
                f"GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `{cat}`.`{sch.split('.', 1)[1]}` TO `account users`"]
    return out


def main(argv):
    app = bool(argv) and argv[0] == "--app"
    argv = argv[1:] if app else argv
    if len(argv) < 2:
        print(__doc__)
        return 2
    cats = [a for a in argv[1:] if "." not in a]
    schemas = [a for a in argv[1:] if "." in a]
    lines = (app_grant_plan(argv[0], cats) if cats else []) + app_shared_read_plan(argv[0], schemas) if app else grant_plan(argv[0], argv[1:])
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
