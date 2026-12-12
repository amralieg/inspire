#!/usr/bin/env python3
"""REQ-822: print the read grants a walk identity needs on scale-fixture catalogs, so no grant is ever made by hand.

Usage: python3 scripts/grant_walk_identity.py PRINCIPAL CATALOG [CATALOG...]
Prints one GRANT statement per line (run them in a SQL editor as a catalog owner). Offline; touches nothing.
"""
import ast
import pathlib
import sys

# One list: the installer's SCAN_GRANTS (read as source, so no databricks.sdk import), minus READ METADATA, which only the App needs.
_SRC = (pathlib.Path(__file__).resolve().parents[1] / "installer" / "inspire_setup.py").read_text()
READ = tuple(p for p in ast.literal_eval(next(l for l in _SRC.splitlines() if l.startswith("SCAN_GRANTS = ")).split("= ", 1)[1]) if p != "READ METADATA")


def grant_plan(principal, catalogs):
    """USE CATALOG and BROWSE on each catalog; USE SCHEMA, SELECT and READ VOLUME on it too (inherited by every schema and table)."""
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    print("\n".join(grant_plan(argv[0], argv[1:])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
