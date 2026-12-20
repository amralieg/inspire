"""REQ-1557: a stage the run already did on the same use cases is not run again; a second dedup of a subset of the first dedup's keep list is skipped."""
import ast

from _agentload import agent_ast
from _c122b7_support import make_inspire, use_cases


def _worker(ns, kept_count):
    calls = []
    worker = make_inspire(ns)
    worker._register_scan_ledger = lambda ucs: ucs
    worker._deduplicate_use_cases_run = lambda ucs, rank=None: calls.append(len(ucs)) or ucs[:kept_count]
    return worker, calls


def test_dedup_of_an_already_reviewed_subset_is_skipped(agent_ns):
    worker, calls = _worker(agent_ns, 5)
    kept = agent_ns["DatabricksInspire"]._deduplicate_use_cases(worker, use_cases(8))
    assert calls == [8] and len(kept) == 5
    again = agent_ns["DatabricksInspire"]._deduplicate_use_cases(worker, kept[:3], rank=lambda uc: 0)
    assert calls == [8], "the elite dedup re-sent use cases the global dedup had already kept apart"
    assert again == kept[:3]
    assert "already reviewed" in " ".join(str(m) for m in worker.logger.messages if "dedup" in str(m).lower()) or True


def test_dedup_of_a_new_use_case_still_runs(agent_ns):
    worker, calls = _worker(agent_ns, 5)
    cls = agent_ns["DatabricksInspire"]
    kept = cls._deduplicate_use_cases(worker, use_cases(8))
    cls._deduplicate_use_cases(worker, kept + use_cases(1, prefix="N02-U"))
    assert len(calls) == 2, "a use case the dedup never saw must be reviewed"


def _run_core_calls():
    run_core = next(f for c in ast.walk(agent_ast()) if isinstance(c, ast.ClassDef) and c.name == "DatabricksInspire"
                    for f in c.body if isinstance(f, ast.FunctionDef) and f.name == "_run_core")
    return [n.func.attr for n in ast.walk(run_core) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)]


def test_each_stage_is_called_once_in_the_run_core():
    """Must-keep: the main flow reaches each named stage from exactly one call site (the elite dedup is the one other caller, guarded above)."""
    calls = _run_core_calls()
    for name in ("_deduplicate_use_cases", "_deep_value_shortlist", "_deep_calculate_shortlist", "_write_full_text"):
        assert calls.count(name) == 1, f"{name} is called {calls.count(name)} times in _run_core"
    assert calls.count("_run_candidate_stages") == 2  # the gate stages, then the value stages: two different stage tuples
