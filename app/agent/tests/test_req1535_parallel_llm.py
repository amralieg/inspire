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


def test_deep_value_backs_off_on_429_and_does_not_fail(agent_ns, monkeypatch):
    waits = fast_sleep(agent_ns, monkeypatch)
    seen = {}

    def call(**kw):
        n = seen[kw["display_name"]] = seen.get(kw["display_name"], 0) + 1
        if n <= 2:
            raise RuntimeError(THROTTLE)
        return json.dumps(DEEP)
    ucs = use_cases(3)
    agent_ns["DatabricksInspire"]._deep_value_shortlist(_deep_worker(agent_ns, call), ucs)
    assert all(uc.get("Deep Value") for uc in ucs), "a throttled call was dropped instead of retried"
    assert len(waits) >= 6 and max(waits) > min(waits), f"waits did not grow: {waits}"


def test_non_throttle_error_is_not_retried(agent_ns, monkeypatch):
    fast_sleep(agent_ns, monkeypatch)
    calls = []

    def call(**kw):
        calls.append(1)
        raise ValueError("bad schema")
    ucs = use_cases(1)
    agent_ns["DatabricksInspire"]._deep_value_shortlist(_deep_worker(agent_ns, call), ucs)
    assert len(calls) == 1 and "Deep Value" not in ucs[0]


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


def test_full_text_backs_off_on_429(agent_ns, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    monkeypatch.setitem(runtime, "full_text_batch_size", 2)
    waits = fast_sleep(agent_ns, monkeypatch)
    tries = {}

    def run_worker(**kw):
        tries[kw["step_name"]] = tries.get(kw["step_name"], 0) + 1
        if tries[kw["step_name"]] == 1:
            raise RuntimeError(THROTTLE)
        return _full_text_answer(kw)
    out = agent_ns["DatabricksInspire"]._write_full_text(_full_text_worker(agent_ns, run_worker), use_cases(6))
    assert out["written"] == 6 and not out["kept_compact"], out
    assert waits, "no back-off wait was taken"
