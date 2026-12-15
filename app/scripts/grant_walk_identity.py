#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py [--app] PRINCIPAL CATALOG [CATALOG...]
--app: the walk App's service principal (client id); adds BROWSE and READ METADATA so the Build MVP wizard can read sources.
Prints one GRANT statement per line (run them in a SQL editor as a catalog owner). Offline; touches nothing.
"""
import sys

READ = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")


def grant_plan(principal, catalogs):
    """USE CATALOG and BROWSE on each catalog; USE SCHEMA, SELECT and READ VOLUME on it too (inherited by every schema and table)."""
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


# REQ-445: the walk App's own service principal reads source tables through the wizard's preflight, which reads each table's ABAC
# policies and needs READ METADATA (not part of SELECT or ALL PRIVILEGES). Without it the Build MVP wizard stops at Permission Required.
APP_READ = ("USE CATALOG", "USE SCHEMA", "SELECT", "BROWSE", "READ METADATA", "READ VOLUME")


def app_grant_plan(app_principal, catalogs):
    """The grants a walk App's service principal (its client id) needs on each source or scratch output catalog, READ METADATA included."""
    return [f"GRANT {', '.join(APP_READ)} ON CATALOG `{c}` TO `{app_principal}`" for c in catalogs]


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    app = argv[0] == "--app"
    argv = argv[1:] if app else argv
    if len(argv) < 2:
        print(__doc__)
        return 2
    print("\n".join((app_grant_plan if app else grant_plan)(argv[0], argv[1:])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
