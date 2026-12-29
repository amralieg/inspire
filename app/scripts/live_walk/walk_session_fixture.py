import argparse, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
import ten_million_fixture as tm
import grant_walk_identity as gw

SCHEMA = "inspire_fx_walksess"
TABLES = ("orders_fx", "orders_fx2")
ROWS = 3000


def grants(catalog, schema, principals):
    gw.refuse_noacc([catalog])
    return [s for p in principals for s in gw.schema_plan(p, [f"{catalog}.{schema}"])]


def ensure_all(sql, catalog, schema, tables, rows, ledger, principals):
    fqns = [tm.ensure(sql, catalog, schema, t, rows, ledger)[0] for t in tables]
    for statement in grants(catalog, schema, principals):
        sql(statement)
    return fqns


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--catalog", required=True)
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--warehouse", required=True)
    ap.add_argument("--schema", default=SCHEMA)
    ap.add_argument("--grant", action="append", default=[], help="principal (app or walk identity) given USE/SELECT/READ METADATA on the fixture schema")
    args = ap.parse_args(argv)
    fqns = ensure_all(tm.api_sql(args.profile, args.warehouse), args.catalog, args.schema, TABLES, ROWS, args.ledger, args.grant)
    print("TABLES=" + ",".join(fqns))
    return 0


if __name__ == "__main__":
    sys.exit(main())
