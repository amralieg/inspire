import gzip
import json
import logging
import pathlib
import types

import pytest

from unit.s01_person_reads_test import LIB, _Spark, notebook, _ns, ns

LOG = logging.getLogger("req1598")
TABLES = ["a", "b", "c", "d"]


def _rows(tables):
    rows = [{"view": "schemata", "catalog_name": "cat", "schema_name": "sch"}]
    for t in tables:
        rows.append({"view": "tables", "table_catalog": "cat", "table_schema": "sch", "table_name": t, "table_type": "MANAGED", "data_source_format": "DELTA"})
        rows.append({"view": "columns", "table_catalog": "cat", "table_schema": "sch", "table_name": t, "column_name": f"{t}_id",
                     "data_type": "INT", "is_nullable": "NO", "ordinal_position": 1})
    return rows


def _snapshot(tmp_path, tables):
    path = tmp_path / f"snap_{''.join(tables)}.jsonl.gz"
    with gzip.open(path, "wt", encoding="utf-8") as handle:
        handle.write("\n".join(json.dumps(r) for r in _rows(tables)) + "\n")
    return str(path)


def _domain_run(ns, path, tables):
    spark = _Spark()
    ns["SparkSession"] = types.SimpleNamespace(builder=types.SimpleNamespace(getOrCreate=lambda: spark))
    scope = ",".join(f"cat.sch.{t}" for t in tables)
    dl = ns["DataLoader"]("", "", scope, LOG, enable_two_pass=False, enable_column_sampling=False, max_parallelism=2,
                          metadata_snapshot=ns["parse_metadata_snapshot"](path))
    sent = []
    refuse = dl.spark.sql
    dl.spark.sql = lambda *a, **k: (sent.append(a[0] if a else k), refuse(*a, **k))[1]
    details = {t: dl._get_table_details("cat", "sch", t) for t in tables}
    return dl, details, sent + spark.statements


def test_two_domain_runs_over_disjoint_tables_read_only_snapshot_rows(ns, tmp_path):
    path = _snapshot(tmp_path, TABLES)
    for tables in (["a", "b"], ["c", "d"]):
        dl, details, sent = _domain_run(ns, path, tables)
        assert sent == []
        assert {t: [row[3] for row in rows] for t, rows in details.items()} == {t: [f"{t}_id"] for t in tables}
        assert dl.metadata_unavailable == {}


def test_a_domain_whose_tables_miss_the_snapshot_issues_no_sql_and_names_the_snapshot(ns, tmp_path):
    path = _snapshot(tmp_path, ["a", "b"])
    dl, details, sent = _domain_run(ns, path, ["c", "d"])
    assert sent == []
    assert details == {"c": [], "d": []}
    reasons = sorted(entry["reason"] for entry in dl.metadata_unavailable.values())
    assert reasons == [ns["METADATA_SNAPSHOT_MISSING"]] * 2
    assert all("DESCRIBE" not in r and "not read" not in r for r in reasons)


def test_a_catalog_missing_from_the_snapshot_lists_nothing_through_sql(ns, tmp_path):
    path = _snapshot(tmp_path, ["a"])
    dl, _, _ = _domain_run(ns, path, ["a"])
    sent = []
    refuse = dl.spark.sql
    dl.spark.sql = lambda *a, **k: (sent.append(a[0] if a else k), refuse(*a, **k))[1]
    assert dl._fetch_schemas_for_catalog("other") == []
    assert dl._fetch_tables_for_schema("other", "sch") == []
    assert sent == []
    assert {e["reason"] for e in dl.metadata_unavailable.values()} == {ns["METADATA_SNAPSHOT_MISSING"]}
