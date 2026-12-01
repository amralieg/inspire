import logging


def _no_information_schema(*a, **kw):
    raise RuntimeError("no information_schema offline")


def test_two_pass_empty_schema_is_not_reported_as_failed(fresh_ns):
    fresh_ns["_metadata_rows"] = _no_information_schema
    dl = fresh_ns["DataLoader"]("", "", "", logging.getLogger("v161_empty_schema"), enable_two_pass=True,
                                enable_column_sampling=False, max_parallelism=4)
    tables = {("cat", "empty"): [], ("cat", "full"): ["t1", "t2"]}
    dl.database_queue = sorted(tables)
    dl.explicit_schemas_set = set(tables)
    dl._fetch_tables_for_schema = lambda cat, sch, limit=None, offset=0: [f"{cat}.{sch}.`{t}`" for t in tables[(cat, sch)]]
    info = fresh_ns["TableSizeInfo"]
    dl.size_analyzer.analyze_table_sizes_batch = lambda chunk, caps, max_parallelism=20: [
        info(c, s, t, num_columns=5, size_category="small") for c, s, t in chunk]
    dl._initialize_all_tables()
    assert dl.metadata_unavailable == {}
    assert dl.all_table_tuples == [("cat", "full", "t1"), ("cat", "full", "t2")]


# REQ-593e: with a metadata snapshot (read by the App as the person) the loader runs no information_schema, SHOW or DESCRIBE SQL, and a data read
# of a table outside the snapshot is refused.
def _snapshot():
    def view(cols, rows):
        return {"columns": cols, "rows": rows}
    s = [["table_catalog", "string"], ["table_schema", "string"], ["table_name", "string"]]
    return {"version": 1, "catalogs": {"cat": {
        "schemata": view([["catalog_name", "string"], ["schema_name", "string"]], [["cat", "sch"]]),
        "tables": view(s + [["table_type", "string"], ["comment", "string"], ["data_source_format", "string"], ["last_altered", "string"]],
                       [["cat", "sch", "a", "MANAGED", None, "DELTA", None], ["cat", "sch", "b", "MANAGED", None, "DELTA", None]]),
        "columns": view(s + [["column_name", "string"], ["data_type", "string"], ["comment", "string"], ["is_nullable", "string"], ["ordinal_position", "bigint"]],
                        [["cat", "sch", "a", "id", "INT", None, "NO", 1], ["cat", "sch", "b", "a_id", "INT", None, "YES", 1]]),
        "table_constraints": view([["constraint_catalog", "string"], ["constraint_schema", "string"], ["constraint_name", "string"]] + s + [["constraint_type", "string"]],
                                  [["cat", "sch", "pk_a", "cat", "sch", "a", "PRIMARY KEY"]]),
        "key_column_usage": view([["constraint_catalog", "string"], ["constraint_schema", "string"], ["constraint_name", "string"]] + s
                                 + [["column_name", "string"], ["ordinal_position", "bigint"], ["position_in_unique_constraint", "bigint"]],
                                 [["cat", "sch", "pk_a", "cat", "sch", "a", "id", 1, None]]),
        "referential_constraints": view([["constraint_catalog", "string"], ["constraint_schema", "string"], ["constraint_name", "string"],
                                         ["unique_constraint_catalog", "string"], ["unique_constraint_schema", "string"], ["unique_constraint_name", "string"]], []),
        "table_tags": view([["catalog_name", "string"], ["schema_name", "string"], ["table_name", "string"], ["tag_name", "string"], ["tag_value", "string"]], []),
        "column_tags": view([["catalog_name", "string"], ["schema_name", "string"], ["table_name", "string"], ["column_name", "string"], ["tag_name", "string"], ["tag_value", "string"]], []),
        "row_filters": view(s, [["cat", "sch", "b"]]),
        "column_masks": view(s, []),
    }}}


class _Frame:
    def __init__(self, spark, rows, cols):
        self.spark, self.rows, self.cols = spark, rows, cols

    def createOrReplaceTempView(self, name):
        self.spark.views[name] = (self.cols, self.rows)


class _Row:
    def __init__(self, cols, row):
        self.__dict__.update(dict(zip(cols, row)))


class _Spark:
    """Answers a snapshot view's rows (filtered by :schema) and records every statement."""
    def __init__(self):
        self.statements, self.views = [], {}

    def createDataFrame(self, rows, ddl):
        return _Frame(self, rows, [part.split()[0].strip("`") for part in ddl.split(",")])

    def sql(self, query, args=None):
        self.statements.append(query)
        name = next((n for n in self.views if n in query), None)
        spark = self

        class Result:
            def collect(self_inner):
                if name is None:
                    return []
                cols, rows = spark.views[name]
                schema = (args or {}).get("schema")
                return [_Row(cols, r) for r in rows if schema is None or schema in (r[cols.index("table_schema")] if "table_schema" in cols else schema,)]
        return Result()


def _loader(fresh_ns, tmp_path, readable=True):
    import json
    import types
    spark = _Spark()
    fresh_ns["SparkSession"] = types.SimpleNamespace(builder=types.SimpleNamespace(getOrCreate=lambda: spark))
    path = tmp_path / "snap.json"
    path.write_text(json.dumps(_snapshot()))
    probe = spark.sql
    spark.sql = lambda q, args=None: (_ for _ in ()).throw(RuntimeError("PERMISSION_DENIED")) if "`b`" in q and "LIMIT 0" in q else probe(q, args)
    dl = fresh_ns["DataLoader"]("", "cat.sch", "", logging.getLogger("req593"), enable_two_pass=False, enable_column_sampling=False,
                                max_parallelism=2, metadata_snapshot=str(path))
    return dl, spark


def test_snapshot_loader_runs_no_information_schema_sql(fresh_ns, tmp_path):
    dl, spark = _loader(fresh_ns, tmp_path)
    dl._load_schema_metadata("cat", "sch", ["a", "b"], include_tags=True)
    assert [q for q in spark.statements if any(w in q.lower() for w in ("information_schema", "show ", "describe "))] == []
    assert dl.table_metadata[dl._lkey("cat", "sch", "a")]["table_type"] == "MANAGED"
    assert [c["name"] for c in dl._table_columns[dl._lkey("cat", "sch", "a")]] == ["id"]
    assert dl.primary_keys


def test_snapshot_allowlist_and_needs_access(fresh_ns, tmp_path):
    dl, spark = _loader(fresh_ns, tmp_path)
    assert dl.needs_access == ["cat.sch.b"]
    deep = fresh_ns["DeepEvidence"](spark, None, logging.getLogger("req593"))
    import pytest
    with pytest.raises(fresh_ns["DeepEvidencePolicied"]):
        deep._read("row_count", "cat.sch.b", "SELECT COUNT(*) AS n FROM cat.sch.b")
    with pytest.raises(fresh_ns["DeepEvidencePolicied"]):
        deep._read("row_count", "cat.other.zzz", "SELECT COUNT(*) AS n FROM cat.other.zzz")


# REQ-593e (b): the row filter and column mask listing reads the person's snapshot too, and no Discover metadata collector is handed the job's
# own session while a snapshot is loaded.
def test_snapshot_policied_tables_come_from_the_snapshot(fresh_ns, tmp_path):
    dl, spark = _loader(fresh_ns, tmp_path)
    before = len(spark.statements)
    assert fresh_ns["collect_policied_tables"](dl.spark, {("cat", "sch")}, logging.getLogger("req593")) == ["cat.sch.b"]
    assert [q for q in spark.statements[before:] if "information_schema" in q.lower()] == []


def test_discover_metadata_collectors_use_the_snapshot_session():
    import pathlib
    import re
    source = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text(encoding="utf-8")
    assert re.findall(r"collect_(?:metric_views|policied_tables)\((?:self\.spark|getattr\(self, \"spark\")", source) == []
    assert 'metadata_snapshot=self._implement_param("inspire_metadata_snapshot")' in source
