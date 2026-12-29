import ast

from _agentload import agent_ast
from _c122b7_support import make_inspire, use_cases
from test_req1557_stage_once import _worker

LOOPS = (ast.For, ast.AsyncFor, ast.While, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp, ast.Lambda)


def _methods():
    cls = next(c for c in ast.walk(agent_ast()) if isinstance(c, ast.ClassDef) and c.name == "DatabricksInspire")
    return [f for f in cls.body if isinstance(f, ast.FunctionDef)]


def _is_dedup_call(node):
    return isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "_deduplicate_use_cases"


def test_only_the_run_core_and_the_elite_overlap_call_the_global_dedup():
    callers = {f.name for f in _methods() if any(_is_dedup_call(n) for n in ast.walk(f))}
    assert callers == {"_run_core", "_dedup_elite_overlap"}, f"a discovery chunk worker can run its own dedup: {sorted(callers)}"


def test_the_run_core_global_dedup_is_not_inside_a_loop_or_a_worker():
    run_core = next(f for f in _methods() if f.name == "_run_core")
    for outer in ast.walk(run_core):
        if isinstance(outer, LOOPS) and outer is not run_core:
            assert not any(_is_dedup_call(n) for n in ast.walk(outer)), "the global dedup runs once per chunk, not once over the merged output"


def test_the_merged_parallel_discovery_output_is_deduped_in_one_call(agent_ns, monkeypatch):
    worker, calls = _worker(agent_ns, monkeypatch, 9)
    chunks = [use_cases(4, prefix=f"N0{c}-U") for c in range(3)]
    merged = [uc for chunk in chunks for uc in chunk]
    kept = agent_ns["DatabricksInspire"]._deduplicate_use_cases(worker, merged)
    assert calls == [12], f"the dedup saw {calls}: it must see all 12 merged use cases in one call"
    assert len(kept) == 9
