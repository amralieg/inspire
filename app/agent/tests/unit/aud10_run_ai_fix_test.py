"""REQ-AUD-10: a failed Inspire run asks the model once what to do with the error, logs the answer, and runs again only when it says retry."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from v191_steps_close_and_failed_runs_test import _inspire  # noqa: E402


def _asked(ns, answer):
    obj, seen = _inspire(ns), []

    def llm(kind, prompt, schema, skip_cache=False):
        seen.append((kind, prompt))
        return answer

    obj._implement_vibes_llm = llm
    return obj, seen


def test_req_aud_10_a_failed_run_gets_one_ai_fix_attempt_with_its_error_and_logs_it(agent_ns):
    obj, seen = _asked(agent_ns, {"repair": "retry", "why": "the warehouse was busy"})
    assert obj.ai_fix_failed_run(RuntimeError("warehouse timed out; injected-error-7")) is True
    assert len(seen) == 1 and "injected-error-7" in seen[0][1]
    assert any("[RUN-AI-FIX" in msg and "retry" in msg for _lvl, msg in obj.logger.records), obj.logger.records
    assert obj.ai_fix_failed_run(RuntimeError("again")) is False and len(seen) == 1


def test_req_aud_10_a_stop_answer_or_a_cancel_gets_no_rerun(agent_ns):
    obj, seen = _asked(agent_ns, {"repair": "stop", "why": "a grant is missing"})
    assert obj.ai_fix_failed_run(RuntimeError("PERMISSION missing")) is False and len(seen) == 1
    cancelled, seen = _asked(agent_ns, {"repair": "retry", "why": "x"})
    assert cancelled.ai_fix_failed_run(KeyboardInterrupt()) is False and not seen


def test_req_aud_10_a_model_that_cannot_answer_leaves_the_run_failed(agent_ns):
    obj, _seen = _asked(agent_ns, None)

    def boom(*a, **k):
        raise RuntimeError("endpoint down")

    obj._implement_vibes_llm = boom
    assert obj.ai_fix_failed_run(RuntimeError("x")) is False


def test_req_aud_10_main_reruns_once_when_the_fix_says_retry():
    import ast
    lib = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "inspire_lib.py")
    tree = ast.parse(open(lib, encoding="utf-8").read())
    main = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "main")
    handlers = [h for h in ast.walk(main) if isinstance(h, ast.ExceptHandler) and getattr(h.type, "id", "") == "Exception"]
    calls = [n for h in handlers for n in ast.walk(h) if isinstance(n, ast.Attribute) and n.attr == "ai_fix_failed_run"]
    assert len(calls) == 1 and any(isinstance(n, ast.Continue) for h in handlers for n in ast.walk(h))
