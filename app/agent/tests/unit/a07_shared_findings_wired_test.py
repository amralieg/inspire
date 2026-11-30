"""A07 G7 part B (REQ-587, T-587-A-07; REQ-589): the shared session findings are wired into the real run entries.

Part A (a07_shared_findings_test.py) tests the helpers. These tests drive the entries a run really goes through:
  run()                              the metadata scan loop (data_loader.getNextTables)
  _collect_discovery_evidence()      the per-table data read (DeepEvidence.profile_table)
  _rank_domains()                    the cross-domain step
  _deduplicate_use_cases()           the use-case dedup entry
  _register_scan_ledger()            the run identity written to the ledger
A run is "planned" when its writer carries run_plan (REQ-587 G5). An unplanned run must behave exactly as before.
Fail-first acceptance tests; the builder never edits them.
"""
import contextlib
import logging
import types

import pytest

from v120_run_offline_smoke_test import COLUMNS, _Loader, _build, quiet_root_logger  # noqa: F401

SESSION = 4242


def _scorer(uc_id):
    if uc_id == "AI01-UC02":
        return None
    return {"use_case_id": uc_id, "quality_label": "High", "quality_score": 4.0, "priority_score": 7.0,
            "quality_summary": "Columns `id` and `amount` aggregated by store give the KPI that drives the outcome."}


class _CountingLoader(_Loader):
    def __init__(self, columns):
        super().__init__(columns)
        self.calls = 0

    def getNextTables(self, n):
        self.calls += 1
        return super().getNextTables(n)


def _plan(plan_id):
    return {"plan_id": plan_id, "session_id": str(SESSION)}


def _run_obj(ns, tmp_path, name, plan_id=None, backend=None, logs=None):
    path = tmp_path / name
    path.mkdir()
    obj = _build(ns, path, "Good", {"Medium", "High", "Very High", "Ultra High"}, _scorer)
    obj.data_loader = _CountingLoader(list(COLUMNS))
    if plan_id:
        obj.atomic_writer.run_plan = _plan(plan_id)
        obj._g7_scan_store = ns["InspireSessionScan"](backend, SESSION, (logs if logs is not None else []).append)
    return obj


def _bare(ns, plan_id=None, backend=None, logs=None, **attrs):
    """A DatabricksInspire with only what the entry under test touches."""
    obj = ns["DatabricksInspire"].__new__(ns["DatabricksInspire"])
    obj.logger = logging.getLogger("a07_wired")
    obj.session_id = SESSION
    obj.atomic_writer = types.SimpleNamespace(run_plan=_plan(plan_id) if plan_id else None, enabled=False,
                                              inspire_database="", spark=None)
    obj._pipeline_step = lambda *a, **kw: contextlib.nullcontext()
    if plan_id:
        obj._g7_scan_store = ns["InspireSessionScan"](backend, SESSION, (logs if logs is not None else []).append)
    for key, value in attrs.items():
        setattr(obj, key, value)
    return obj


def test_a_two_planned_runs_scan_metadata_once(agent_ns, tmp_path, quiet_root_logger):
    backend = agent_ns["InspireScanMemoryBackend"]()
    logs1, logs2 = [], []
    run1 = _run_obj(agent_ns, tmp_path, "r1", "plan-A", backend, logs1)
    run2 = _run_obj(agent_ns, tmp_path, "r2", "plan-B", backend, logs2)
    run1.run()
    run2.run()
    assert run1.data_loader.calls > 0
    assert run2.data_loader.calls == 0, "the second planned run of the session scanned the metadata again"
    assert any("[SCAN-CACHE] hit session scan" in line for line in logs2)
    assert not any("[SCAN-CACHE] hit session scan" in line for line in logs1)


def _evidence_rig(ns, plan_id, backend, logs, profiled):
    class FakeDeep:
        max_tables, max_joins = 10, 0

        def __init__(self, *a, **kw):
            pass

        def profile_table(self, table_sql, label, columns, tags=None, known_rows=None):
            profiled.append(label)
            return {"rows": 5, "sampled": False, "columns": {}}

        def summary(self):
            return {"tables_read_count": len(profiled)}

    ns["DeepEvidence"] = FakeDeep
    ns["collect_metric_views"] = lambda *a, **kw: []
    ns["collect_policied_tables"] = lambda *a, **kw: set()
    ns["collect_usage_signals"] = lambda *a, **kw: {"available": False, "reason": "test"}
    ns["discovery_ai_sees_aggregates"] = lambda *a, **kw: False
    return _bare(ns, plan_id, backend, logs, spark=None, data_loader=None, discovery_type=None,
                 _evidence_join_candidates=lambda tables: [], _plan_progress_batches=lambda *a, **kw: None,
                 _profile_joined_datasets=lambda *a, **kw: set(), _evidence_progress=lambda message: None)


def test_b_measured_table_is_read_once_across_planned_runs(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    profiled, logs1, logs2 = [], [], []
    details = [("c", "s", "hub", "id", "bigint", ""), ("c", "s", "hub", "amount", "double", "")]
    cls = agent_ns["DatabricksInspire"]
    first = cls._collect_discovery_evidence(_evidence_rig(agent_ns, "plan-A", backend, logs1, profiled), details)
    second = cls._collect_discovery_evidence(_evidence_rig(agent_ns, "plan-B", backend, logs2, profiled), details)
    assert profiled == ["c.s.hub"], profiled
    assert second["profiles"] == first["profiles"] and first["profiles"]
    assert any("[SCAN-CACHE] hit c.s.hub" in line for line in logs2)


def test_b_unplanned_run_reads_every_time(agent_ns):
    profiled = []
    details = [("c", "s", "hub", "id", "bigint", "")]
    cls = agent_ns["DatabricksInspire"]
    for _ in range(2):
        cls._collect_discovery_evidence(_evidence_rig(agent_ns, None, None, None, profiled), details)
    assert profiled == ["c.s.hub", "c.s.hub"]


def test_c_cross_domain_step_issues_no_new_scan(agent_ns, caplog):
    backend = agent_ns["InspireScanMemoryBackend"]()
    profiled = []
    details = [("c", "s", "hub", "id", "bigint", "")]
    cls = agent_ns["DatabricksInspire"]
    run1 = _evidence_rig(agent_ns, "plan-A", backend, [], profiled)
    cls._collect_discovery_evidence(run1, details)
    run1._g7_scan_store.register_candidate("plan-A", "UC-1", "Alpha idea", ["c.s.hub", "c.s.x"], "k1", "Alpha")
    run1._g7_scan_store.register_candidate("plan-A", "UC-2", "Beta idea", ["c.s.hub", "c.s.y"], "k2", "Beta")
    before = list(profiled)
    # RC5-587-02: an "All Tables" run has no table_domains; the step still runs from the ledger and the cache
    run1.table_domains = {}
    ucs = [{"No": "UC-1"}, {"No": "UC-2"}, {"No": "UC-3"}]
    with caplog.at_level(logging.INFO, logger="a07_wired"):
        cls._cross_domain_step(run1, ucs)
    assert profiled == before
    combos = run1.cross_domain_candidates
    assert len(combos) == 1 and set(combos[0]["candidates"]) == {"UC-1", "UC-2"} and "c.s.hub" in combos[0]["tables"]
    assert [u.get("cross_domain") for u in ucs] == [True, True, None]
    assert "[CROSS-DOMAIN FIRED] 1 combinations from 2 ledger cards" in caplog.text


def test_c_unplanned_run_has_no_cross_domain_step(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    run = _bare(agent_ns)
    cls._cross_domain_step(run, [{"No": "UC-1"}])
    assert not getattr(run, "cross_domain_candidates", None)


def test_c_loss_pools_marker_reaches_the_run_log_file(agent_ns):
    import os
    import re
    lib = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "inspire_lib.py")
    text = open(lib, encoding="utf-8").read()
    assert re.findall(r'log_print\(f?"\[[A-Z0-9_ -]+ FIRED', text) == [], "a FIRED marker written with log_print never reaches the log file"


def _uc(no, statement="Reduce churn by early outreach"):
    return {"No": no, "Name": statement, "Statement": statement, "Tables Involved": "c.s.a, c.s.b", "KPI": "Churn Rate",
            "Business Domain": "Alpha"}


def test_d_duplicate_from_run_two_merges_at_dedup_entry(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    run1 = _bare(agent_ns, "plan-A", backend)
    run2 = _bare(agent_ns, "plan-B", backend)
    assert [u["No"] for u in cls._register_scan_ledger(run1, [_uc("UC-1")])] == ["UC-1"]
    dup = _uc("UC-9", "reduce  churn by early outreach!")
    kept = cls._deduplicate_use_cases(run2, [dup])
    assert kept == [] and dup["merged_into"] == "UC-1"
    assert any(r.get("merged_into") == "UC-1" and r["card_id"] == "UC-9" for r in run1._g7_scan_store.ledger())


def test_e_run_identity_is_plan_id_then_run_id_then_job_run_id(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    planned = _bare(agent_ns, "plan-A", backend, run_id="r7", job_run_id="j7")
    cls._register_scan_ledger(planned, [_uc("UC-1", "idea one")])
    only_run = _bare(agent_ns, "plan-B", backend, run_id="r8", job_run_id="j8")
    only_run.atomic_writer.run_plan = None
    cls._register_scan_ledger(only_run, [_uc("UC-2", "idea two")])
    only_job = _bare(agent_ns, "plan-C", backend, job_run_id="j9")
    only_job.atomic_writer.run_plan = None
    cls._register_scan_ledger(only_job, [_uc("UC-3", "idea three")])
    ids = {r["card_id"]: r["run_id"] for r in planned._g7_scan_store.ledger()}
    assert ids == {"UC-1": "plan-A", "UC-2": "r8", "UC-3": "j9"}


def test_e_two_processes_of_one_session_count_as_two_runs(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    one = _bare(agent_ns, "plan-A", backend)
    two = _bare(agent_ns, "plan-B", backend)
    cls._register_scan_ledger(one, [_uc("UC-1")])
    kept = cls._register_scan_ledger(two, [_uc("UC-2")])
    assert kept == [] and not any(u.get("No") == "UC-2" for u in kept)


def test_f_unplanned_single_run_is_unchanged(agent_ns, tmp_path, quiet_root_logger):
    plain = _run_obj(agent_ns, tmp_path, "plain")
    plain.run()
    backend = agent_ns["InspireScanMemoryBackend"]()
    logs = []
    planned = _run_obj(agent_ns, tmp_path, "planned", "plan-A", backend, logs)
    planned.run()
    calls = lambda o: sorted(c[0] for c in o.ai_agent.calls)
    assert calls(plain) == calls(planned), "a first planned run changed the LLM call sequence"
    assert plain.data_loader.calls > 0
    assert getattr(plain, "_g7_scan_store", None) in (None, False)
    unplanned_kept = _bare(agent_ns, None, None)
    ucs = [_uc("UC-1"), _uc("UC-2")]
    assert agent_ns["DatabricksInspire"]._register_scan_ledger(unplanned_kept, ucs) == ucs


def test_d_global_dedup_names_the_keeper_on_every_removed_use_case(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    run = _bare(agent_ns, "plan-A", backend)
    ucs = [_uc("UC-1", "Reduce churn by early outreach"), _uc("UC-2", "Cut churn through proactive outreach"),
           _uc("UC-3", "Lower churn with early customer outreach")]
    ucs = cls._register_scan_ledger(run, ucs)
    assert len(ucs) == 3
    kept = cls._parse_dedup_response(run, "use_case_id,honesty_score,honesty_justification\nUC-1,90,keep\n", ucs, "Global Deduplication")
    assert [u["No"] for u in kept] == ["UC-1"]
    assert [u.get("merged_into") for u in ucs] == [None, "UC-1", "UC-1"]
    assert set(run._g7_merged_cards) == {"UC-2", "UC-3"}
    merged = {r["card_id"] for r in run._g7_scan_store.ledger() if r.get("merged_into") == "UC-1"}
    assert merged == {"UC-2", "UC-3"}
