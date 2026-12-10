"""w35 (REQ-787, REQ-274): Discover has no time budget; a run measures every scheduled batch and is never labelled partial by time."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from a04_prioritise_test import _build, _method, _scorer, cand, ACCEPT_ALL  # noqa: E402


def test_a_long_running_run_still_measures_every_batch(agent_ns, tmp_path, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    monkeypatch.setitem(runtime, "discover_schedule_batch", 2)
    monkeypatch.setitem(runtime, "discover_time_budget_minutes", 1)  # the removed setting must have no effect
    obj = _build(agent_ns, tmp_path, "Good", ACCEPT_ALL, _scorer)
    obj._run_started_at = time.time() - 10_000
    _method(agent_ns, "_measure_scheduled")
    ucs = [cand(f"M{i}", "c.s.orders", **{"Tables Involved": "cat.sch.orders"}) for i in range(6)]
    batches = []
    obj._measure_candidates = lambda b: batches.append([u["No"] for u in b])
    measured, unreached = obj._measure_scheduled(ucs)
    assert len(measured) == 6 and unreached == [] and len(batches) == 3, (len(measured), len(unreached), batches)


def test_REQ_787b_the_budget_setting_label_and_check_are_gone(agent_ns):  # REQ-787b
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    assert "discover_time_budget_minutes" not in runtime
    assert "budget_partial_text" not in agent_ns
    for name in ("_discover_budget_spent", "_note_budget_skip", "_budget_partial_text"):
        assert not hasattr(agent_ns["DatabricksInspire"], name), name
