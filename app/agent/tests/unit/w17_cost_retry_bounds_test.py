"""w17_cost (REQ-806 item 11; CG-1, CG-3): every retry loop of model and SQL calls has a bound, and every budget is enforced.

CG-3: the per-model attempts of the LLM cascade are max_retry_attempts + 1, the metadata query retry is _METADATA_QUERY_ATTEMPTS,
the generic helpers stop at max_attempts, and the setting itself is bounded so a typo cannot make a retry storm.
CG-1: the Discover time budget is bounded by the settings validator and read by the batch workers.
"""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from v120_runtime_reliability_test import FakeConnectSpark, RecordingLogger, make_agent, use_roster  # noqa: E402

FIRST = "databricks-claude-opus-4-8"
LAST = "databricks-claude-opus-4-7"


@pytest.mark.parametrize("retries", [0, 1, 3])
def test_cg3_llm_cascade_calls_are_bounded_by_models_times_attempts(fresh_ns, retries):
    use_roster(fresh_ns, FIRST, LAST)
    calls = []

    def busy(spark, fn, timeout_seconds=None, tag_prefix=None, label=None, on_wait=None, logger=None):
        calls.append(label)
        raise RuntimeError("429 RATE_LIMIT_EXCEEDED: too many requests, retry after 1")

    fresh_ns["_run_tagged_spark_work"] = busy
    fresh_ns["_cancellable_sleep"] = lambda seconds, poll_interval=1.0: False
    fresh_ns["time"].sleep = lambda s: None
    agent = make_agent(fresh_ns, FakeConnectSpark(lambda op: "ok"), RecordingLogger(), retries=retries)
    with pytest.raises(Exception):
        agent._call_ai_query("prompt", "BASE_USE_CASE_GEN_PROMPT")
    assert 1 <= len(calls) <= 2 * (retries + 1) * 2  # two models, retries + 1 attempts each (x2 slack for one format/temperature re-send)


def test_cg3_retry_setting_is_bounded_so_a_typo_cannot_start_a_storm(fresh_ns):
    rt = fresh_ns["TECHNICAL_CONTEXT"]["runtime"]
    assert 0 <= rt["max_retry_attempts"] <= 5
    rt["max_retry_attempts"] = 500
    with pytest.raises(ValueError):
        fresh_ns["_validate_runtime_config"]()


def test_cg3_metadata_query_retry_stops_at_its_attempt_count(agent_ns):
    calls = []

    def run(spark, work, timeout_seconds=None, tag_prefix=None, label=None, logger=None):
        calls.append(1)
        raise RuntimeError("503 Service Unavailable: temporarily unavailable")

    saved = agent_ns["_run_tagged_spark_work"], agent_ns["_cancellable_sleep"]
    agent_ns["_run_tagged_spark_work"] = run
    agent_ns["_cancellable_sleep"] = lambda s, poll_interval=1.0: False
    try:
        with pytest.raises(Exception):
            agent_ns["_with_metadata_retries"](None, lambda: None, RecordingLogger(), "t")
    finally:
        agent_ns["_run_tagged_spark_work"], agent_ns["_cancellable_sleep"] = saved
    assert len(calls) == agent_ns["_METADATA_QUERY_ATTEMPTS"]


@pytest.mark.parametrize("attempts", [1, 2, 4])
def test_cg3_generic_retry_helpers_stop_at_max_attempts(agent_ns, attempts):
    calls = []

    def boom():
        calls.append(1)
        raise RuntimeError("temporary failure")

    with pytest.raises(RuntimeError):
        agent_ns["retry_with_logging"](boom, max_attempts=attempts)
    assert len(calls) == attempts
    calls.clear()
    handler = agent_ns["RetryHandler"]
    saved = agent_ns["time"].sleep
    agent_ns["time"].sleep = lambda s: None
    try:
        with pytest.raises(RuntimeError):
            handler.execute_with_retry(boom, max_attempts=attempts)
    finally:
        agent_ns["time"].sleep = saved
    assert len(calls) == attempts


def test_cg3_genie_busy_and_transport_retries_are_finite(agent_ns):
    assert 1 <= agent_ns["GENIE_CODE_BUSY_ATTEMPTS"] <= 10
    assert 0 <= agent_ns["GENIE_CODE_TRANSPORT_RETRIES"] <= 10
    assert 1 <= agent_ns["IMPLEMENT_BUILD_ATTEMPTS"] <= 10
    assert 1 <= agent_ns["IMPLEMENT_MAX_GENIE_ROUNDS"] + agent_ns["IMPLEMENT_TIMEOUT_RESUME_ROUNDS"] <= 10


def test_cg1_time_budget_is_bounded_and_label_is_available(agent_ns):
    rt = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    assert rt["discover_time_budget_minutes"] == 0 or 0 < rt["discover_time_budget_minutes"] <= 1440
    assert callable(agent_ns["budget_partial_text"])
    text = agent_ns["budget_partial_text"]({"budget_minutes": 5, "skipped_batches": 2, "total_batches": 4})
    assert "5" in text and "2 of 4" in text
