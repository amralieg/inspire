"""Live drill CLI (run by the coordinator against a workspace): python -m drill <command> from app/agent/release."""
import argparse
import json
import sys

from .client import DrillClient
from .core import audit_run, check_grants, diff, grant_rows, inventory, load_allow


def _emit(obj, out):
    text = json.dumps(obj, indent=2, sort_keys=True)
    if out:
        open(out, "w").write(text + "\n")
    print(text)


def build_parser():
    p = argparse.ArgumentParser(prog="drill")
    p.add_argument("--profile")
    p.add_argument("--warehouse-id")
    p.add_argument("--out", help="also write the JSON here")
    sub = p.add_subparsers(dest="cmd", required=True)
    i = sub.add_parser("inventory")
    i.add_argument("--app", required=True)
    i.add_argument("--catalog", required=True, help="the Inspire catalog")
    i.add_argument("--schema", action="append", help="limit to this schema (repeatable)")
    i.add_argument("--job-match", default="inspire")
    i.add_argument("--scope-match", default="inspire")
    i.add_argument("--count-table", action="append", default=[], help="source table cat.sch.tbl whose row count must not change")
    d = sub.add_parser("diff")
    d.add_argument("before")
    d.add_argument("after")
    d.add_argument("--expect-empty", action="store_true", help="uninstall check: nothing in `after` may remain")
    g = sub.add_parser("grants")
    g.add_argument("--app", required=True)
    g.add_argument("--catalog", required=True)
    g.add_argument("--schema", action="append")
    g.add_argument("--allow", required=True, help="allow-list JSON: {\"allow\": [\"SCHEMA:SELECT\", ...], \"allow_flags\": []}")
    a = sub.add_parser("audit-run")
    a.add_argument("--catalog", required=True)
    a.add_argument("--schema", required=True)
    a.add_argument("--session-id", required=True)
    a.add_argument("--expect-usecases", type=int)
    a.add_argument("--label-column", default="domain")
    return p


def main(argv=None, client=None):
    args = build_parser().parse_args(argv)
    if args.cmd == "diff":
        res = diff(json.load(open(args.before)), json.load(open(args.after)), args.expect_empty)
        _emit(res, args.out)
        return 0 if res["ok"] else 1
    client = client or DrillClient(args.profile, args.warehouse_id)
    if args.cmd == "inventory":
        _emit(inventory(client, args.app, args.catalog, args.schema, args.job_match, args.scope_match, args.count_table), args.out)
        return 0
    if args.cmd == "grants":
        app = client.app(args.app)
        sp = app.get("sp_client_id") or app.get("sp_name")
        inv = inventory(client, args.app, args.catalog, args.schema)
        dump = grant_rows(client, sp, args.catalog, [s.split(".")[1] for s in inv["schemas"]], inv["tables"], inv["volumes"])
        res = check_grants(dump, load_allow(args.allow))
        res["principal"], res["rows"], res["flags_seen"] = sp, dump["rows"], dump["flags"]
        _emit(res, args.out)
        return 0 if res["ok"] else 1
    res = audit_run(client, args.catalog, args.schema, args.session_id, args.expect_usecases, args.label_column)
    _emit(res, args.out)
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
