"""REQ-1557: a stage the run already did on the same use cases is not run again; a second dedup of a subset of the first dedup's keep list is skipped."""
import ast

from _agentload import agent_ast
from _c122b7_support import make_inspire, use_cases


def _worker(ns, monkeypatch, kept_count):
    """A worker whose one-shot global dedup call is a stub; the real _deduplicate_use_cases and _deduplicate_use_cases_run run around it."""
    calls = []
    monkeypatch.setitem(ns, "get_models_by_type", lambda kind: [{"name": "thinker", "llm_endpoint_name": "ep"}])
    monkeypatch.setitem(ns, "get_context_limit_chars_for_model", lambda model, language: 10 ** 9)
    worker = make_inspire(ns)
    worker._register_scan_ledger = lambda ucs: ucs
    worker._build_dedup_markdown = lambda ucs: "table"
    worker._prompt_overhead_chars = lambda name: 0
    worker._get_generation_instruction_for_prompt = lambda name: ""
    worker._emit_pipeline_status = lambda **kw: 1
    worker._request_dedup = lambda step, vars_, ucs, label, rank=None, start_from_model=None: calls.append(len(ucs)) or ucs[:kept_count]
    return worker, calls


def test_dedup_of_an_already_reviewed_subset_is_skipped(agent_ns, monkeypatch):
    worker, calls = _worker(agent_ns, monkeypatch, 5)
    kept = agent_ns["DatabricksInspire"]._deduplicate_use_cases(worker, use_cases(8))
    assert calls == [8] and len(kept) == 5
    again = agent_ns["DatabricksInspire"]._deduplicate_use_cases(worker, kept[:3], rank=lambda uc: 0)
    assert calls == [8], "the elite dedup re-sent use cases the global dedup had already kept apart"
    assert again == kept[:3]


def test_a_renamed_reviewed_use_case_is_still_skipped(agent_ns, monkeypatch):
    """Run 281714188080064: "Shortening long use case names" renames survivors before the best-of-best overlap dedup; the same cards must not be re-sent."""
    worker, calls = _worker(agent_ns, monkeypatch, 5)
    cls = agent_ns["DatabricksInspire"]
    kept = cls._deduplicate_use_cases(worker, use_cases(8))
    for uc in kept:
        uc["Name"] = "Shorter " + uc["Name"]
    cls._deduplicate_use_cases(worker, kept[:4], rank=lambda uc: 0)
    assert calls == [8], "a rename made the reviewed use cases look new"


def test_a_dropped_card_that_comes_back_is_deduped_again(agent_ns, monkeypatch):
    worker, calls = _worker(agent_ns, monkeypatch, 5)
    cls = agent_ns["DatabricksInspire"]
    ucs = use_cases(8)
    cls._deduplicate_use_cases(worker, ucs)  # keeps ucs[:5], drops ucs[5:]
    cls._deduplicate_use_cases(worker, ucs[:3] + [ucs[6]])
    assert len(calls) == 2, "a card the dedup dropped was treated as reviewed"


def test_the_reviewed_set_is_cleared_at_run_start():
    run_core = next(f for c in ast.walk(agent_ast()) if isinstance(c, ast.ClassDef) and c.name == "DatabricksInspire"
                    for f in c.body if isinstance(f, ast.FunctionDef) and f.name == "_run_core")
    names = {t.attr for n in ast.walk(run_core) if isinstance(n, ast.Assign) for tgt in n.targets
             for t in ([tgt] if isinstance(tgt, ast.Attribute) else [e for e in getattr(tgt, "elts", []) if isinstance(e, ast.Attribute)])}
    assert {"_dedup_reviewed_keys", "_dedup_reviewed_cards"} <= names


def test_dedup_of_a_new_use_case_still_runs(agent_ns, monkeypatch):
    worker, calls = _worker(agent_ns, monkeypatch, 5)
    cls = agent_ns["DatabricksInspire"]
    kept = cls._deduplicate_use_cases(worker, use_cases(8))
    cls._deduplicate_use_cases(worker, kept + [dict(use_cases(1, prefix="N02-U")[0], Name="A different use case")])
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
