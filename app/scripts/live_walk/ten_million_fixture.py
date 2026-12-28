"""REQ-080: a 10M-row source table in an owned scratch schema, built with serverless SQL.
  python3 ten_million_fixture.py --profile my-aws --catalog C --ledger L            # create or verify (idempotent)
  python3 ten_million_fixture.py --profile my-aws --catalog C --ledger L --cleanup  # dry run
  python3 ten_million_fixture.py --profile my-aws --catalog C --ledger L --cleanup --execute
Prints FQN=<catalog.schema.table> and ROWS=<count>. Only a schema this script recorded in the ledger is dropped.
"""
import argparse, json, os, re, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import owned_cleanup as ow

ROWS = 10_000_000
SCHEMA = "inspire_fx_req080_10m"
TABLE = "orders_10m"
IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def check(*names):
    for name in names:
        if not IDENT.match(name):
            raise ValueError(f"unsafe identifier: {name!r}")


def create_sql(catalog, schema, table, rows):
    return (f"CREATE OR REPLACE TABLE `{catalog}`.`{schema}`.`{table}` AS SELECT id AS order_id, "
            f"concat('customer_', cast(id % 100000 AS string)) AS customer, cast(id % 1000 AS int) AS region_code, "
            f"cast((id % 9973) / 7.0 AS decimal(12,2)) AS amount, date_add(date'2020-01-01', cast(id % 2000 AS int)) AS order_date "
            f"FROM range({rows})")


def ensure(sql, catalog, schema, table, rows, ledger):
    check(catalog, schema, table)
    fqn = f"{catalog}.{schema}.{table}"
    if sql(f"SELECT 1 FROM system.information_schema.schemata WHERE catalog_name='{catalog}' AND schema_name='{schema}'") == [] \
            and f"{catalog}.{schema}" not in ow.owned_names(ledger):
        ow.record(ledger, f"{catalog}.{schema}")
    sql(f"CREATE SCHEMA IF NOT EXISTS `{catalog}`.`{schema}`")
    if f"{catalog}.{schema}" not in ow.owned_names(ledger):
        raise RuntimeError(f"{catalog}.{schema} already existed and is not recorded as owned in {ledger}")
    try:
        have = sql(f"SELECT COUNT(*) FROM `{catalog}`.`{schema}`.`{table}`")
    except RuntimeError:
        have = []
    if not have or int(have[0][0]) != rows:
        sql(create_sql(catalog, schema, table, rows))
        have = sql(f"SELECT COUNT(*) FROM `{catalog}`.`{schema}`.`{table}`")
    return fqn, int(have[0][0])


def cleanup(sql, catalog, schema, table, ledger, delete, execute=False):
    check(catalog, schema, table)
    name = f"{catalog}.{schema}"
    keep, _ = ow.plan([name], ow.owned_names(ledger))
    if keep and execute:
        sql(f"DROP TABLE IF EXISTS `{catalog}`.`{schema}`.`{table}`")
    return ow.run([name], ow.owned_names(ledger), delete, execute)


def api_sql(profile, warehouse):
    def call(statement):
        body = {"warehouse_id": warehouse, "statement": statement, "wait_timeout": "50s", "on_wait_timeout": "CONTINUE"}
        out = _api(profile, "post", "/api/2.0/sql/statements", body)
        while out["status"]["state"] in ("PENDING", "RUNNING"):
            time.sleep(5)
            out = _api(profile, "get", f"/api/2.0/sql/statements/{out['statement_id']}")
        if out["status"]["state"] != "SUCCEEDED":
            raise RuntimeError(out["status"].get("error", {}).get("message", out["status"]["state"]))
        return out.get("result", {}).get("data_array", [])
    return call


def _api(profile, verb, path, body=None):
    cmd = ["databricks", "api", verb, path, "--profile", profile]
    if body is not None:
        cmd += ["--json", json.dumps(body)]
    done = subprocess.run(cmd, capture_output=True, text=True)
    if done.returncode:
        raise RuntimeError(done.stderr.strip()[:300])
    return json.loads(done.stdout)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--catalog", required=True)
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--warehouse", required=True)
    ap.add_argument("--schema", default=SCHEMA)
    ap.add_argument("--table", default=TABLE)
    ap.add_argument("--cleanup", action="store_true")
    ap.add_argument("--execute", action="store_true")
    args = ap.parse_args(argv)
    sql = api_sql(args.profile, args.warehouse)
    if args.cleanup:
        delete = lambda name: subprocess.run(["databricks", "schemas", "delete", name, "--profile", args.profile], check=True)
        cleanup(sql, args.catalog, args.schema, args.table, args.ledger, delete, args.execute)
        return 0
    fqn, rows = ensure(sql, args.catalog, args.schema, args.table, ROWS, args.ledger)
    print(f"FQN={fqn}\nROWS={rows}")
    return 0 if rows == ROWS else 1


if __name__ == "__main__":
    sys.exit(main())
