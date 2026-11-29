"""A07 G7c (REQ-587 D587-2, T-587-A-07; REQ-589): the shared scan is cached per table, so each planned run reads its own scope.

Two planned runs of one session normally carry different tables (one plan per domain). The session store caches each table's
metadata (columns, declared foreign keys, primary key) under session_id + table fqn + metadata fingerprint:
  (1) plans A{t1,t2} and B{t2,t3}: run B scans and uses exactly {t2,t3}; t2's metadata is scanned once across both runs; B never sees t1.
  (2) run B's foreign-key graph and FK-augmented columns equal the same run B with no cache.
  (3) a table served from the cache counts as read: DeepEvidence tables_read (source "cache") and the coverage ledger match an uncached run.
Must keep: an unplanned run scans through the loader exactly as before.
Fail-first acceptance tests; the builder never edits them.
"""
import contextlib
import logging
import types
from collections import defaultdict

from v120_run_offline_smoke_test import COLUMNS, _Loader, _build, quiet_root_logger  # noqa: F401

SESSION = 5150
T1, T2, T3 = "cat.sch.t1", "cat.sch.t2", "cat.sch.t3"
ROWS = {
    T1: [("cat", "sch", "t1", "id", "bigint", ""), ("cat", "sch", "t1", "t2_id", "bigint", "")],
    T2: [("cat", "sch", "t2", "id", "bigint", ""), ("cat", "sch", "t2", "t3_id", "bigint", ""), ("cat", "sch", "t2", "amount", "double", "")],
    T3: [("cat", "sch", "t3", "id", "bigint", ""), ("cat", "sch", "t3", "label", "string", "")],
}
FKS = {  # declared keys, as DataLoader._load_constraints puts them in foreign_key_graph (8-tuples)
    ("cat", "sch", "t1"): [("cat", "sch", "t1", "t2_id", "cat", "sch", "t2", "id")],
    ("cat", "sch", "t2"): [("cat", "sch", "t2", "t3_id", "cat", "sch", "t3", "id")],
}


class _ScopeLoader:
    """The DataLoader surface the scan uses. Its own scope (01_uc_metadata) is all three tables; every read is recorded."""

    enable_column_sampling = False
    max_parallelism = 2

    def __init__(self):
        self.foreign_key_graph = defaultdict(list)
        self.primary_keys = {}
        self.table_metadata = {}
        self.sampled_tables = {}
        self._constraints_loaded = set()
        self.seen = []        # every table whose metadata this loader read, in any way
        self.fetched = []     # tables read through _fetch_batch_details
        self._full = None

    @staticmethod
    def _lkey(catalog, schema, table):
        return (str(catalog).lower(), str(schema).lower(), str(table).lower())

    def _read(self, fqn):
        self.seen.append(fqn)
        key = tuple(fqn.split("."))
        if key in FKS:
            self.foreign_key_graph[key] = list(FKS[key])
            self._constraints_loaded.add(key)
        self.primary_keys[key] = ["id"]
        self.table_metadata[key] = {"comment": f"table {key[2]}"}
        return list(ROWS[fqn])

    def _fetch_batch_details(self, batch_table_tuples, max_workers, executor_name, label):
        out = []
        for c, s, t in batch_table_tuples:
            fqn = f"{c}.{s}.{t}".lower()
            self.fetched.append(fqn)
            out.extend(self._read(fqn))
        return out

    def _ensure_constraints(self, table_tuples):
        return None

    def _get_table_details(self, catalog, schema, table, apply_sampling=True):
        return self._read(f"{catalog}.{schema}.{table}".lower())

    def getNextTables(self, n):
        if self._full is None:
            self._full = [self._read(fqn) for fqn in (T1, T2, T3)]
        return self._full.pop(0) if self._full else None

    def merge_inferred_foreign_keys(self, cols):
        return 0


def _plan(plan_id, core, context=()):
    return {"plan_id": plan_id, "session_id": str(SESSION), "core_tables": list(core), "context_tables": list(context)}


def _bare(ns, plan=None, backend=None, logs=None, loader=None):
    obj = ns["DatabricksInspire"].__new__(ns["DatabricksInspire"])
    obj.logger = logging.getLogger("a07_scope")
    obj.session_id = SESSION
    obj.scan_parallelism = 1
    obj.atomic_writer = types.SimpleNamespace(run_plan=plan, enabled=False, inspire_database="", spark=None)
    obj._pipeline_step = lambda *a, **kw: contextlib.nullcontext()
    obj.data_loader = loader if loader is not None else _ScopeLoader()
    if plan:
        obj._g7_scan_store = ns["InspireSessionScan"](backend, SESSION, (logs if logs is not None else []).append)
    return obj


def _drain(ns, obj):
    """The run() scan loop: each batch, then the FK augmentation the run applies to it."""
    cls = ns["DatabricksInspire"]
    batches, augmented = [], []
    while True:
        batch = cls._scan_next_tables(obj)
        if batch is None:
            return batches, augmented
        batches.append(list(batch))
        augmented.append(sorted(tuple(r) for r in cls._augment_columns_with_foreign_keys(obj, list(batch))))


def _tables(batches):
    return {f"{r[0]}.{r[1]}.{r[2]}".lower() for batch in batches for r in batch}


def _graph(loader):
    return {tuple(k): sorted(tuple(r) for r in v) for k, v in loader.foreign_key_graph.items() if v}


def test_1_run_b_reads_exactly_its_own_scope_and_t2_is_scanned_once(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    logs_b = []
    run_a = _bare(agent_ns, _plan("plan-A", [T1, T2]), backend)
    run_b = _bare(agent_ns, _plan("plan-B", [T3], [T2]), backend, logs_b)
    batches_a, _ = _drain(agent_ns, run_a)
    batches_b, _ = _drain(agent_ns, run_b)
    assert _tables(batches_a) == {T1, T2}
    assert _tables(batches_b) == {T2, T3}, "run B used tables outside its plan"
    assert T1 not in run_b.data_loader.seen, "run B read t1, which is not in its plan"
    assert set(run_b.data_loader.seen) <= {T2, T3}
    scans_of_t2 = run_a.data_loader.seen.count(T2) + run_b.data_loader.seen.count(T2)
    assert scans_of_t2 == 1, f"t2 metadata was scanned {scans_of_t2} times across the two runs"
    assert any(f"[SCAN-CACHE] hit {T2}" in line for line in logs_b)
    assert not any("session scan" in line for line in logs_b), "the whole-session scan key is still in use"


def test_2_run_b_fk_graph_and_augmented_columns_equal_an_uncached_run(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    _drain(agent_ns, _bare(agent_ns, _plan("plan-A", [T1, T2]), backend))
    cached = _bare(agent_ns, _plan("plan-B", [T3], [T2]), backend)
    batches_cached, aug_cached = _drain(agent_ns, cached)
    uncached = _bare(agent_ns, _plan("plan-B", [T3], [T2]), agent_ns["InspireScanMemoryBackend"]())
    batches_plain, aug_plain = _drain(agent_ns, uncached)
    assert sorted(map(sorted, batches_cached)) == sorted(map(sorted, batches_plain))
    graph = lambda g: {k: v for k, v in g.items() if f"{k[0]}.{k[1]}.{k[2]}" in (T2, T3)}
    assert graph(_graph(cached.data_loader)) == graph(_graph(uncached.data_loader)) and graph(_graph(uncached.data_loader)), \
        "run B's foreign-key graph is empty or differs on a cache hit"
    assert aug_cached == aug_plain, "FK-augmented columns differ on a cache hit"
    lkey = ("cat", "sch", "t2")
    assert cached.data_loader.primary_keys.get(lkey) == uncached.data_loader.primary_keys.get(lkey) == ["id"]


def _evidence_rig(ns, plan, backend, profiled):
    base = ns["DeepEvidence"]

    class ReadingDeep(base):
        def profile_table(self, table_sql, label, columns, tags=None, known_rows=None):
            profiled.append(label)
            self.statements.append({"kind": "row_count", "tables": [label], "status": "ok", "seconds": 0.0, "rows": 1})
            return {"rows": 5, "sampled": False, "columns": {}}

    ns["DeepEvidence"] = ReadingDeep
    ns["collect_metric_views"] = lambda *a, **kw: []
    ns["collect_policied_tables"] = lambda *a, **kw: set()
    ns["collect_usage_signals"] = lambda *a, **kw: {"available": False, "reason": "test"}
    ns["discovery_ai_sees_aggregates"] = lambda *a, **kw: False
    obj = _bare(ns, plan, backend)
    obj.spark, obj.data_loader, obj.discovery_type = None, None, None
    obj._evidence_join_candidates = lambda tables: []
    obj._plan_progress_batches = lambda *a, **kw: None
    obj._profile_joined_datasets = lambda *a, **kw: set()
    obj._evidence_progress = lambda message: None
    obj._implement_builder = lambda: ""
    obj._implement_builder_label = lambda: ""
    return obj


def test_3a_cached_profile_counts_as_read_in_run_facts(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    rows_a = [r for t in (T1, T2) for r in ROWS[t]]
    rows_b = [r for t in (T2, T3) for r in ROWS[t]]
    profiled = []
    cls._collect_discovery_evidence(_evidence_rig(agent_ns, _plan("plan-A", [T1, T2]), backend, profiled), rows_a)
    cached = cls._collect_discovery_evidence(_evidence_rig(agent_ns, _plan("plan-B", [T3], [T2]), backend, profiled), rows_b)
    plain = cls._collect_discovery_evidence(_evidence_rig(agent_ns, _plan("plan-B", [T3], [T2]),
                                                          agent_ns["InspireScanMemoryBackend"](), []), rows_b)
    assert profiled.count(T2) == 1, "t2 was profiled twice in one session"
    access = cached["data_access"]
    assert access["tables_read"] == plain["data_access"]["tables_read"] == [T2, T3], access
    assert access["tables_read_count"] == plain["data_access"]["tables_read_count"] == 2
    assert access.get("tables_read_from_cache") == [T2], "a table served from the cache is not marked with source cache"


def _run_obj(ns, tmp_path, name, plan, backend):
    path = tmp_path / name
    path.mkdir()
    obj = _build(ns, path, "Good", {"Medium", "High", "Very High", "Ultra High"},
                 lambda uc_id: {"use_case_id": uc_id, "quality_label": "High", "quality_score": 4.0, "priority_score": 7.0,
                                "quality_summary": "Columns `id` and `amount` aggregated by store give the KPI that drives the outcome."})
    obj.data_loader = _Loader(list(COLUMNS))
    obj.atomic_writer.run_plan = plan
    obj._g7_scan_store = ns["InspireSessionScan"](backend, SESSION, lambda line: None)
    return obj


def _ledger_tables(obj):
    return sorted(row["item"] for row in (obj.coverage_ledger or {}).get("rows") or [] if row["type"] == "table")


def test_3b_coverage_ledger_of_cached_run_equals_uncached_run(agent_ns, tmp_path, quiet_root_logger):
    orders, items, stores = "cat.sch.orders", "cat.sch.items", "cat.sch.stores"
    backend = agent_ns["InspireScanMemoryBackend"]()
    _run_obj(agent_ns, tmp_path, "a", _plan("plan-A", [orders, items]), backend).run()
    cached = _run_obj(agent_ns, tmp_path, "b", _plan("plan-B", [stores], [items]), backend)
    cached.run()
    plain = _run_obj(agent_ns, tmp_path, "b0", _plan("plan-B", [stores], [items]), agent_ns["InspireScanMemoryBackend"]())
    plain.run()
    assert _ledger_tables(plain), "the uncached run recorded no table dispositions"
    assert _ledger_tables(cached) == _ledger_tables(plain), "the coverage ledger of the cached run lost or gained tables"
    assert not any(orders in item for item in _ledger_tables(cached)), "run B's ledger carries run A's table"


def test_keep_unplanned_run_scans_through_the_loader(agent_ns):
    obj = _bare(agent_ns, None)
    batches, _ = _drain(agent_ns, obj)
    assert _tables(batches) == {T1, T2, T3}
    assert obj.data_loader.fetched == [] and obj.data_loader.seen[:3] == [T1, T2, T3]  # then the FK augmentation reads
