import ast
import pathlib
import threading
import time
from concurrent.futures import ThreadPoolExecutor

LIB = pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py"
SRC = LIB.read_text(encoding="utf-8")
TREE = ast.parse(SRC)


def _helper():
    node = next((n for n in TREE.body if isinstance(n, ast.FunctionDef) and n.name == "run_profiles_parallel"), None)
    assert node is not None
    ns = {"ThreadPoolExecutor": ThreadPoolExecutor, "DEEP_EVIDENCE_PROFILE_WORKERS": 4}
    exec(compile(ast.Module([node], []), "lib", "exec"), ns)
    return ns["run_profiles_parallel"]


def test_results_keep_input_order_and_run_concurrently():
    run = _helper()
    seen, lock, peak, live = set(), threading.Lock(), [0], [0]

    def work(n):
        with lock:
            live[0] += 1
            peak[0] = max(peak[0], live[0])
            seen.add(threading.get_ident())
        time.sleep(0.05)
        with lock:
            live[0] -= 1
        return n * 2

    assert run([1, 2, 3, 4], work) == [2, 4, 6, 8]
    assert peak[0] > 1 and len(seen) > 1


def test_one_item_or_one_worker_runs_inline_and_a_failure_propagates():
    run = _helper()
    assert run([5], lambda n: threading.get_ident()) == [threading.get_ident()]
    assert run([1, 2], lambda n: threading.get_ident(), workers=1) == [threading.get_ident()] * 2
    def boom(n):
        raise ValueError("boom")
    try:
        run([1, 2, 3], boom)
    except ValueError:
        return
    raise AssertionError("a failing profile must propagate")


def test_discovery_evidence_profiles_tables_through_the_parallel_helper():
    cls = next(n for n in ast.walk(TREE) if isinstance(n, ast.FunctionDef) and n.name == "_collect_discovery_evidence")
    calls = [c.func.id for c in ast.walk(cls) if isinstance(c, ast.Call) and isinstance(c.func, ast.Name)]
    assert "run_profiles_parallel" in calls
