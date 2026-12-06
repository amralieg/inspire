"""Drill logic: inventory, diff, grants, audit-run. Pure functions over a DrillClient (real or fake)."""
import json

INVENTORY_VERSION = 1
CATEGORIES = ("jobs", "schemas", "tables", "volumes", "secret_scopes", "grants")
RUN_TABLES = ("__inspire_session", "__inspire_step_ledger", "__inspire_usecases", "__inspire_implement")
ALWAYS_FORBIDDEN = {"ALL_PRIVILEGES"}
FORBIDDEN_FLAGS = {"METASTORE_OWNER", "WORKSPACE_ADMIN"}


def _q(*parts):
    return ".".join(f"`{p}`" for p in parts)


def inventory(client, app_name, catalog, schemas=None, job_match="inspire", scope_match="inspire", count_tables=()):
    """Every object the installer creates. `schemas` limits the schemas read (default: all in the catalog)."""
    app = client.app(app_name)
    sp = app.get("sp_client_id") or app.get("sp_name")
    inv = {"version": INVENTORY_VERSION, "app": app, "catalog": catalog,
           "jobs": sorted(j["name"] for j in client.jobs(job_match)),
           "schemas": [], "tables": [], "volumes": [],
           "secret_scopes": sorted(s for s in client.secret_scopes() if scope_match.lower() in s.lower()),
           "grants": [], "row_counts": {}}
    try:
        names = sorted(schemas) if schemas else sorted(s for s in client.schemas(catalog) if s != "information_schema")
    except Exception as exc:
        names = []
        inv["errors"] = [f"schemas of {catalog}: {exc}"]
    for s in names:
        inv["schemas"].append(f"{catalog}.{s}")
        inv["tables"] += [f"{catalog}.{s}.{t['name']}" for t in client.tables(catalog, s)]
        inv["volumes"] += [f"{catalog}.{s}.{v}" for v in client.volumes(catalog, s)]
    inv["tables"].sort()
    inv["volumes"].sort()
    if sp:
        inv["grants"] = grant_rows(client, sp, catalog, names, inv["tables"], inv["volumes"])["rows"]
    for t in count_tables:
        parts = t.split(".")
        inv["row_counts"][t] = int(client.sql(f"SELECT COUNT(*) AS n FROM {_q(*parts)}")[0]["n"])
    return inv


def grant_rows(client, principal, catalog, schema_names, tables=(), volumes=()):
    """Effective grants of the principal as 'TYPE name PRIVILEGE' rows, plus admin-level flags."""
    targets = [("catalog", catalog)] + [("schema", f"{catalog}.{s}") for s in schema_names]
    targets += [("table", t) for t in tables] + [("volume", v) for v in volumes]
    rows = []
    for kind, name in targets:
        for p in client.effective_grants(kind, name, principal):
            rows.append(f"{kind.upper()} {name} {p}")
    return {"principal": principal, "rows": sorted(rows), "flags": sorted(client.principal_flags(principal))}


def diff(before, after, expect_empty=False):
    """Leftovers = in `after` but not in `before` (all of `after` when expect_empty); missing = in `before` only."""
    out = {"leftovers": {}, "missing": {}, "row_count_changes": {}}
    for cat in CATEGORIES:
        b, a = set(before.get(cat) or []), set(after.get(cat) or [])
        left = sorted(a if expect_empty else a - b)
        miss = [] if expect_empty else sorted(b - a)
        if left:
            out["leftovers"][cat] = left
        if miss:
            out["missing"][cat] = miss
    for t, n in (before.get("row_counts") or {}).items():
        m = (after.get("row_counts") or {}).get(t)
        if m != n:
            out["row_count_changes"][t] = {"before": n, "after": m}
    out["ok"] = not (out["leftovers"] or out["missing"] or out["row_count_changes"])
    return out


def load_allow(path_or_dict):
    data = path_or_dict if isinstance(path_or_dict, dict) else json.load(open(path_or_dict))
    return {"allow": list(data.get("allow", [])), "allow_flags": list(data.get("allow_flags", []))}


def check_grants(dump, allow):
    """An allow entry is 'TYPE:PRIVILEGE' (any object) or 'TYPE:PRIVILEGE@name' (that object only)."""
    allowed = set(allow["allow"])
    extra, forbidden = [], []
    for row in dump["rows"]:
        kind, name, priv = row.split(" ", 2)
        if priv in ALWAYS_FORBIDDEN:
            forbidden.append(row)
        if f"{kind}:{priv}" not in allowed and f"{kind}:{priv}@{name}" not in allowed:
            extra.append(row)
    flags = [f for f in dump["flags"] if f in FORBIDDEN_FLAGS and f not in allow["allow_flags"]]
    unused = sorted(a for a in allowed if not any(r.startswith(a.split(":")[0] + " ") and r.endswith(" " + a.split(":")[1].split("@")[0]) for r in dump["rows"]))
    return {"extra": extra, "forbidden": forbidden, "flags": flags, "unused_allow": unused,
            "ok": not (extra or forbidden or flags)}


def audit_run(client, catalog, schema, session_id, expect_usecases=None, label_column="domain"):
    """Reconcile one run's output tables: row counts per table, label coverage, table sizes."""
    rep = {"session_id": session_id, "tables": {}, "problems": []}
    sid = int(session_id)
    for t in RUN_TABLES:
        fqn = _q(catalog, schema, t)
        try:
            cols = {r["col_name"] for r in client.sql(f"DESCRIBE TABLE {fqn}") if r.get("col_name")}
        except Exception as exc:
            rep["tables"][t] = {"error": str(exc)[:200]}
            rep["problems"].append(f"{t}: cannot read ({str(exc)[:80]})")
            continue
        info = {"rows": None, "size_bytes": None}
        if "session_id" in cols:
            info["rows"] = int(client.sql(f"SELECT COUNT(*) AS n FROM {fqn} WHERE session_id = {sid}")[0]["n"])
        try:
            d = client.sql(f"DESCRIBE DETAIL {fqn}")[0]
            info["size_bytes"] = int(d.get("sizeInBytes") or 0)
        except Exception:
            pass
        if info["rows"] and info["size_bytes"] == 0:
            rep["problems"].append(f"{t}: {info['rows']} rows but size 0")
        if t == "__inspire_usecases" and label_column in cols and info["rows"]:
            rows = client.sql(f"SELECT {_q(label_column)} AS label, COUNT(*) AS n FROM {fqn} WHERE session_id = {sid} GROUP BY 1")
            info["labels"] = {str(r["label"]): int(r["n"]) for r in rows}
            blank = sum(n for k, n in info["labels"].items() if k in ("None", "") or not k.strip())
            if blank:
                rep["problems"].append(f"{t}: {blank} rows with an empty {label_column}")
            if sum(info["labels"].values()) != info["rows"]:
                rep["problems"].append(f"{t}: label counts {sum(info['labels'].values())} != rows {info['rows']}")
        rep["tables"][t] = info
    sess = rep["tables"].get("__inspire_session", {})
    if sess.get("rows") == 0:
        rep["problems"].append(f"no session row for {sid}")
    uc = rep["tables"].get("__inspire_usecases", {}).get("rows")
    if expect_usecases is not None and uc != int(expect_usecases):
        rep["problems"].append(f"use cases {uc} != expected {expect_usecases}")
    rep["ok"] = not rep["problems"]
    return rep
