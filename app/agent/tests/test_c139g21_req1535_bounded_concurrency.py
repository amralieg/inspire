"""REQ-1535: independent LLM calls of one stage run together, bounded by llm_stage_concurrency and the shared limit, and results keep item order.
c139g21: one check on inspire_run_bounded (must-keep) and planted serial / unbounded mutants (must-fail)."""
import threading
import time

import pytest

from _c122b7_support import Gauge


def _peak(ns, workers, items=12, run=None):
    gauge = Gauge()

    def work(i):
        gauge.enter()
        gauge.leave()
        return i * 2
    out = (run or ns["inspire_run_bounded"])(range(items), work, "req1535 check")
    return gauge, out


def _check(ns, run, limit):
    gauge, out = _peak(ns, limit, run=run)
    assert out == [i * 2 for i in range(12)], "results keep item order"
    assert 1 < gauge.peak <= limit, f"peak {gauge.peak} must overlap and stay within {limit}"


def test_req1535_must_keep_calls_overlap_within_the_limit(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["TECHNICAL_CONTEXT"]["runtime"], "llm_stage_concurrency", 4)
    _check(agent_ns, None, 4)
    monkeypatch.setitem(agent_ns["TECHNICAL_CONTEXT"]["runtime"], "global_max_parallelism", 3)
    _check(agent_ns, None, 3)  # never above the shared limit


def test_req1535_must_fail_serial_and_unbounded_mutants_are_caught(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["TECHNICAL_CONTEXT"]["runtime"], "llm_stage_concurrency", 4)
    real = agent_ns["inspire_run_bounded"]
    serial = lambda items, work, label, **kw: [work(i) for i in items]

    def unbounded(items, work, label, **kw):
        items = list(items)
        res = [None] * len(items)
        ts = [threading.Thread(target=lambda k=k, i=i: res.__setitem__(k, work(i))) for k, i in enumerate(items)]
        [t.start() for t in ts]
        [t.join() for t in ts]
        return res
    for mutant in (serial, unbounded):
        with pytest.raises(AssertionError):
            _check(agent_ns, mutant, 4)
    assert real is agent_ns["inspire_run_bounded"]
