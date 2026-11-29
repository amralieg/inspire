"""A07 G7 (REQ-587, T-587-A-07; REQ-589): runs of one session share what they found.

API under test (inspire_lib.py, top level):
  InspireScanMemoryBackend()                   in-memory backend (tests; the Delta backend has the same methods)
  InspireSessionScan(backend, session_id, log) one object per run
    .scan_tables(fqns, fingerprint, fetch)     fetch(missing) -> {fqn: entry}; each table is scanned once per session (per-table key)
    .measure_table(fqn, fingerprint, measure)  cache key = session_id + fqn + fingerprint; logs "[SCAN] <fqn>" / "[SCAN-CACHE] hit <fqn>"
    .register_candidate(run_id, card_id, statement, tables, kpi, domain="") -> {"fingerprint", "card_id", "merged_into"}
    .ledger()                                  every ledger row of the session (dicts)
    .cross_domain()                            combinations from ledger + cache, 0 table scans
Fail-first acceptance tests; the builder never edits them.
"""
import threading

import pytest

NAMES = ("InspireScanMemoryBackend", "InspireSessionScan")


def _mk(ns, backend=None, session_id=11):
    backend = backend or ns["InspireScanMemoryBackend"]()
    logs = []
    return ns["InspireSessionScan"](backend, session_id, logs.append), backend, logs


def test_api_exists(agent_ns):
    for name in NAMES:
        assert name in agent_ns, name


def test_scan_tables_runs_once_per_table_across_two_runs(agent_ns):
    calls = {"harvest": 0}

    def harvest(missing):
        calls["harvest"] += 1
        return {fqn: {"rows": [[fqn, "id"]], "classification": "fact"} for fqn in missing}

    run1, backend, _ = _mk(agent_ns)
    run2, _, _ = _mk(agent_ns, backend)
    first = run1.scan_tables(["c.s.t1", "c.s.t2"], lambda fqn: "f", harvest)
    second = run2.scan_tables(["c.s.t1", "c.s.t2"], lambda fqn: "f", harvest)
    assert calls["harvest"] == 1
    assert first == second and sorted(second) == ["c.s.t1", "c.s.t2"]


def test_hub_table_measured_once_with_logs(agent_ns):
    measured = []

    def measure(fqn):
        def fn():
            measured.append(fqn)
            return {"rows": 5}
        return fn

    run1, backend, logs1 = _mk(agent_ns)
    run2, _, logs2 = _mk(agent_ns, backend)
    assert run1.measure_table("c.s.hub", "fp1", measure("c.s.hub")) == {"rows": 5}
    assert run2.measure_table("c.s.hub", "fp1", measure("c.s.hub")) == {"rows": 5}
    assert measured == ["c.s.hub"]
    assert any("[SCAN] c.s.hub" in line for line in logs1)
    assert any("[SCAN-CACHE] hit c.s.hub" in line for line in logs2)
    assert not any("[SCAN] c.s.hub" in line for line in logs2)


def test_cache_misses_on_changed_fingerprint_or_other_session(agent_ns):
    n = []
    run1, backend, _ = _mk(agent_ns)
    run1.measure_table("c.s.t", "fpA", lambda: n.append(1) or {})
    run1.measure_table("c.s.t", "fpB", lambda: n.append(2) or {})
    other, _, _ = _mk(agent_ns, backend, session_id=99)
    other.measure_table("c.s.t", "fpA", lambda: n.append(3) or {})
    assert n == [1, 2, 3]


def test_duplicate_candidate_yields_no_second_card_and_merges(agent_ns):
    run1, backend, _ = _mk(agent_ns)
    run2, _, _ = _mk(agent_ns, backend)
    a = run1.register_candidate("r1", "UC-1", "Reduce  churn by early outreach!", ["c.s.b", "c.s.a"], "Churn Rate", "Alpha")
    b = run2.register_candidate("r2", "UC-9", "reduce churn by early outreach", ["C.S.A", "c.s.b"], "churn rate", "Alpha")
    assert a["merged_into"] is None and a["card_id"] == "UC-1"
    assert b["fingerprint"] == a["fingerprint"]
    assert b["card_id"] == "UC-1" and b["merged_into"] == "UC-1"
    rows = {r["card_id"]: r for r in run1.ledger()}
    assert rows["UC-1"]["merged_into"] in (None, "")
    assert any(r.get("merged_into") == "UC-1" for r in run1.ledger())
    c = run2.register_candidate("r2", "UC-10", "Forecast demand per region", ["c.s.a"], "mape", "Beta")
    assert c["merged_into"] is None and c["fingerprint"] != a["fingerprint"]


def test_cross_domain_step_scans_nothing_new(agent_ns):
    scans = []
    run1, backend, _ = _mk(agent_ns)
    run1.measure_table("c.s.hub", "f", lambda: scans.append("hub") or {"rows": 1})
    run1.register_candidate("r1", "UC-1", "Alpha idea", ["c.s.hub", "c.s.x"], "k1", "Alpha")
    run1.register_candidate("r1", "UC-2", "Beta idea", ["c.s.hub", "c.s.y"], "k2", "Beta")
    run1.register_candidate("r1", "UC-3", "Beta other", ["c.s.z"], "k3", "Beta")
    before = list(scans)
    combos = run1.cross_domain()
    assert scans == before
    assert len(combos) == 1
    assert set(combos[0]["candidates"]) == {"UC-1", "UC-2"} and "c.s.hub" in combos[0]["tables"]


def test_two_writers_merge_never_delete(agent_ns):
    backend = agent_ns["InspireScanMemoryBackend"]()
    runs = [_mk(agent_ns, backend)[0] for _ in range(2)]

    def work(i):
        for k in range(20):
            runs[i].register_candidate(f"r{i}", f"UC-{i}-{k}", f"idea {k}", [f"c.s.t{k}"], "kpi", "Alpha")

    threads = [threading.Thread(target=work, args=(i,)) for i in range(2)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    rows = runs[0].ledger()
    assert len(rows) == 40
    assert len({r["card_id"] for r in rows if not r.get("merged_into")}) == 20
    assert len({r["card_id"] for r in rows if r.get("merged_into")}) == 20


def test_single_run_without_prior_state_is_unchanged(agent_ns):
    run, _, logs = _mk(agent_ns)
    calls = []
    run.scan_tables(["c.s.t0"], lambda fqn: "f", lambda missing: calls.append(1) or {"c.s.t0": {"rows": []}})
    run.measure_table("c.s.t", "f", lambda: calls.append(2) or {})
    r = run.register_candidate("r1", "UC-1", "solo idea", ["c.s.t"], "k", "Alpha")
    assert calls == [1, 2] and r["merged_into"] is None
    assert not any("[SCAN-CACHE]" in line for line in logs)


def test_delta_backend_uses_merge_and_never_delete(agent_ns):
    import ast
    import os
    lib = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "inspire_lib.py")
    text = open(lib, encoding="utf-8").read()
    node = next(n for n in ast.parse(text).body if isinstance(n, ast.ClassDef) and n.name == "InspireScanDeltaBackend")
    src = ast.get_source_segment(text, node)
    assert "MERGE INTO" in src and "__inspire_scan_cache" in src
    assert "DELETE" not in src.upper()
    assert ".cache(" not in src and ".persist(" not in src and "sparkContext" not in src
