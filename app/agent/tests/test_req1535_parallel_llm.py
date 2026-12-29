"""REQ-1535: the deep value and full-text LLM loops run with bounded concurrency (one shared, configurable limit) and back off on a 429."""
import json
import types

from _c122b7_support import DEEP, THROTTLE, Gauge, fast_sleep, make_inspire, use_cases


def _deep_worker(ns, call):
    return make_inspire(ns, ai_agent=types.SimpleNamespace(_call_ai_query=call))


def test_limit_is_configured_and_bounded(agent_ns):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    assert 1 < runtime["llm_stage_concurrency"] <= runtime["global_max_parallelism"]


def test_deep_value_calls_overlap_within_the_limit(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["TECHNICAL_CONTEXT"]["runtime"], "llm_stage_concurrency", 4)
    gauge = Gauge()

    def call(**kw):
        gauge.enter()
        try:
            return json.dumps(DEEP)
        finally:
            gauge.leave()
    ucs = use_cases(12)
    agent_ns["DatabricksInspire"]._deep_value_shortlist(_deep_worker(agent_ns, call), ucs)
    assert gauge.calls == 12 and all(uc.get("Deep Value") for uc in ucs)
    assert 1 < gauge.peak <= 4, f"peak {gauge.peak}"


def _real_agent(ns, spark_responder):
    """A real AIAgent over a fake Spark: the 429 retry under test is the one in _call_ai_query_impl, not a stub of it."""
    from unit.v120_runtime_reliability_test import FakeConnectSpark, RecordingLogger, make_agent, use_roster
    use_roster(ns, "databricks-claude-opus-4-8")
    waits = []
    ns["_cancellable_sleep"] = lambda seconds, poll_interval=1.0: waits.append(seconds) and False
    return make_agent(ns, FakeConnectSpark(spark_responder), RecordingLogger(), retries=3), waits


def test_deep_value_429_is_retried_by_the_one_inner_retry_path(fresh_ns):
    import threading
    seen, lock = {}, threading.Lock()

    def responder(op):
        key = op["args"]["prompt_text"].split("Use case: ")[1].split("\n")[0]
        with lock:
            seen[key] = seen.get(key, 0) + 1
            if seen[key] == 1:
                raise RuntimeError(THROTTLE)
        return json.dumps(DEEP)
    agent, waits = _real_agent(fresh_ns, responder)
    ucs = use_cases(3)
    fresh_ns["DatabricksInspire"]._deep_value_shortlist(make_inspire(fresh_ns, ai_agent=agent), ucs)
    assert all(uc.get("Deep Value") for uc in ucs), "a throttled call was dropped instead of retried"
    assert len(waits) == 3, f"one inner wait per throttled call, got {waits}"
    assert all(n == 2 for n in seen.values()), f"each call is sent twice (one 429, one answer), not once per retry layer: {seen}"
    assert not hasattr(fresh_ns.get("inspire_call_with_backoff"), "__call__"), "a second retry layer was added again"


def _full_text_worker(ns, run_worker):
    return make_inspire(ns, ai_agent=types.SimpleNamespace(run_worker=run_worker), _business_column_details_global=[],
                        llm_timeout_seconds=300)


def _full_text_answer(kw):
    nos = [row["No"] for row in json.loads(kw["prompt_vars"]["use_cases_json"])]
    return json.dumps([{"No": no, "Solution": f"S {no}", "Business Value": f"V {no}", "High Level Design": f"D {no}"} for no in nos])


def test_full_text_batches_overlap_within_the_limit(agent_ns, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    monkeypatch.setitem(runtime, "llm_stage_concurrency", 3)
    monkeypatch.setitem(runtime, "full_text_batch_size", 2)
    gauge = Gauge()

    def run_worker(**kw):
        gauge.enter()
        try:
            return _full_text_answer(kw)
        finally:
            gauge.leave()
    ucs = use_cases(12)
    out = agent_ns["DatabricksInspire"]._write_full_text(_full_text_worker(agent_ns, run_worker), ucs)
    assert out["written"] == 12 and not out["kept_compact"], out
    assert [uc["Solution"] for uc in ucs] == [f"S {uc['No']}" for uc in ucs]
    assert 1 < gauge.peak <= 3, f"peak {gauge.peak}"


def test_full_text_429_is_retried_by_the_one_inner_retry_path(fresh_ns, monkeypatch):
    import re
    import threading
    monkeypatch.setitem(fresh_ns["TECHNICAL_CONTEXT"]["runtime"], "full_text_batch_size", 2)
    tries, lock = {}, threading.Lock()

    def responder(op):
        text = op["args"]["prompt_text"]
        nos = re.findall(r'"No": "(N01-U\d+)"', text)
        with lock:
            tries[nos[0]] = tries.get(nos[0], 0) + 1
            if tries[nos[0]] == 1:
                raise RuntimeError(THROTTLE)
        return json.dumps([{"No": no, "Solution": f"S {no}", "Business Value": f"V {no}", "High Level Design": f"D {no}"} for no in nos])
    agent, waits = _real_agent(fresh_ns, responder)
    worker = make_inspire(fresh_ns, ai_agent=agent, _business_column_details_global=[], llm_timeout_seconds=300)
    out = fresh_ns["DatabricksInspire"]._write_full_text(worker, use_cases(6))
    assert out["written"] == 6 and not out["kept_compact"], out
    assert len(waits) == 3 and all(n == 2 for n in tries.values()), (waits, tries)


def _elapsed(fn):
    import time
    start = time.perf_counter()
    fn()
    return time.perf_counter() - start


def test_deep_value_wall_time_is_at_most_half_of_the_one_at_a_time_time(agent_ns, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]

    def run(limit):
        monkeypatch.setitem(runtime, "llm_stage_concurrency", limit)
        gauge = Gauge(hold=0.05)

        def call(**kw):
            gauge.enter()
            try:
                return json.dumps(DEEP)
            finally:
                gauge.leave()
        ucs = use_cases(24)
        took = _elapsed(lambda: agent_ns["DatabricksInspire"]._deep_value_shortlist(_deep_worker(agent_ns, call), ucs))
        assert gauge.calls == 24 and all(uc.get("Deep Value") for uc in ucs)
        return took
    one_at_a_time, shipped = run(1), run(runtime["llm_stage_concurrency"] if runtime["llm_stage_concurrency"] > 1 else 8)
    assert shipped <= 0.5 * one_at_a_time, f"deep value took {shipped:.2f}s against {one_at_a_time:.2f}s one at a time"


def test_full_text_wall_time_is_at_most_half_of_the_one_at_a_time_time(agent_ns, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    shipped_limit = runtime["llm_stage_concurrency"]
    monkeypatch.setitem(runtime, "full_text_batch_size", 2)

    def run(limit):
        monkeypatch.setitem(runtime, "llm_stage_concurrency", limit)
        gauge = Gauge(hold=0.3)

        def run_worker(**kw):
            gauge.enter()
            try:
                return _full_text_answer(kw)
            finally:
                gauge.leave()
        ucs = use_cases(12)
        took = _elapsed(lambda: agent_ns["DatabricksInspire"]._write_full_text(_full_text_worker(agent_ns, run_worker), ucs))
        assert gauge.calls == 6
        return took
    one_at_a_time, shipped = run(1), run(shipped_limit)
    assert shipped <= 0.5 * one_at_a_time, f"full text took {shipped:.2f}s against {one_at_a_time:.2f}s one at a time"
