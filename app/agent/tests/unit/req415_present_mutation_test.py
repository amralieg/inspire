import pytest

from req415_ai_function_probe_test import FakeSpark, Log, UNRESOLVED, fresh, ns  # noqa: F401


def fallback_for_missing_function(namespace, probe):
    spark = FakeSpark(calls={"ai_decide": UNRESOLVED})
    probe(spark, Log(), workspace_key="ws-mutation")
    sentence = namespace["ai_function_fallback_sentence"](["ai_decide"])
    assert "ai_decide" in sentence and "write ai_query in their place" in sentence, sentence
    assert namespace["ai_function_fallback_sentence"](["ai_similarity"]) == ""


def test_req415_must_keep_a_function_the_workspace_lacks_falls_back_to_ai_query(fresh):
    fallback_for_missing_function(fresh, fresh["probe_ai_functions"])


def test_req415_must_fail_a_planted_probe_that_calls_everything_available_is_caught(fresh):
    def planted(spark, log, workspace_key="default", api=None):
        fresh["TECHNICAL_CONTEXT"]["ai_function_status"] = {name: "available" for name in ("ai_decide", "ai_similarity")}
        return {}

    with pytest.raises(AssertionError):
        fallback_for_missing_function(fresh, planted)
