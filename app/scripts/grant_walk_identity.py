#!/usr/bin/env python3
import json
import sys

READ = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")
APP_READ = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")
SCHEMA_READ = tuple(p for p in APP_READ if p != "USE CATALOG")
USAGE = "usage: grant_walk_identity.py [--revoke PRINCIPAL CATALOG...] [--app] PRINCIPAL CATALOG... | --schema PRINCIPAL CATALOG.SCHEMA... | --warehouse ID PRINCIPAL | --have PRIV[,PRIV...]"


def refuse_noacc(names):
    bad = [n for n in names if n.split(".", 1)[0].endswith("_noacc")]
    if bad:
        raise SystemExit(f"refused: {bad[0]} is a no-access fixture catalog, a walk never grants on it")


def grant_plan(principal, catalogs):
    return [f"GRANT {', '.join(READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def schema_grant_plan(principal, catalog, schema):
    return [f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{principal}`",
            f"GRANT USE SCHEMA, SELECT, READ VOLUME ON SCHEMA `{catalog}`.`{schema}` TO `{principal}`"]


def app_grant_plan(principal, catalogs):
    return [f"GRANT {', '.join(APP_READ)} ON CATALOG `{c}` TO `{principal}`" for c in catalogs]


def schema_plan(principal, schemas):
    pairs = [q.split(".", 1) for q in schemas]
    return ([f"GRANT USE CATALOG ON CATALOG `{c}` TO `{principal}`" for c in dict.fromkeys(c for c, _ in pairs)]
            + [f"GRANT {', '.join(SCHEMA_READ)} ON SCHEMA `{c}`.`{x}` TO `{principal}`" for c, x in pairs])


def warehouse_plan(principal, warehouse_id):
    return [f"databricks api patch /api/2.0/permissions/warehouses/{warehouse_id} --json "
            + json.dumps({"access_control_list": [{"service_principal_name": principal, "permission_level": "CAN_MANAGE"}]}, separators=(",", ":"))]


def revoke_plan(principal, catalogs):
    return [f"REVOKE USE CATALOG ON CATALOG `{c}` FROM `{principal}`" for c in catalogs]


def show_grants_plan(catalogs):
    return [f"SHOW GRANTS ON CATALOG `{c}`" for c in catalogs]


def main(argv):
    if len(argv) >= 3 and argv[0] == "--revoke":
        print("\n".join(revoke_plan(argv[1], argv[2:]) + show_grants_plan(argv[2:])))
        return 0
    refuse_noacc(a for a in argv if not a.startswith("--"))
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
    if len(argv) >= 2 and argv[0] == "--schema":
        print("\n".join(schema_plan(argv[1], argv[2:])))
        return 0
    if len(argv) >= 3 and argv[0] == "--warehouse":
        print("\n".join(warehouse_plan(argv[2], argv[1])))
        return 0
    if len(argv) < 2:
        print(USAGE, file=sys.stderr)
        return 2
    print("\n".join((app_grant_plan if app else grant_plan)(argv[0], argv[1:])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
