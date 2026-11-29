"""REQ-592 live probe (c): two chat calls that share one prefix; the second reads it from the cache.
Runs only when INSPIRE_LIVE_PROFILE (a Databricks CLI profile) and INSPIRE_LIVE_ENDPOINT (a Claude
serving endpoint) are set. The prefix is about 6,000 tokens: prefixes under the model minimum
(about 1,024 to 4,096 tokens) silently do not cache."""
import os

import pytest

PROFILE = os.environ.get("INSPIRE_LIVE_PROFILE")
ENDPOINT = os.environ.get("INSPIRE_LIVE_ENDPOINT")

pytestmark = pytest.mark.skipif(not (PROFILE and ENDPOINT), reason="live probe: set INSPIRE_LIVE_PROFILE and INSPIRE_LIVE_ENDPOINT")


def test_second_call_with_same_prefix_reads_the_cache(agent_ns, monkeypatch):
    monkeypatch.setenv("DATABRICKS_CONFIG_PROFILE", PROFILE)
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    rules = "\n".join(f"Rule {i:04d}: keep every answer short, factual and in plain words." for i in range(600))
    prefix = "You answer questions about a list of rules.\n" + rules
    usages = []
    for tail in ("Question: how many words are in rule 0001?", "Question: what does rule 0599 say?"):
        body = {"messages": agent_ns["cacheable_chat_messages"](prefix + marker + tail), "max_tokens": 32}
        usages.append(agent_ns["parse_cache_usage"](agent_ns["_llm_chat_invoke"](ENDPOINT, body, timeout_seconds=120)))
    print("PROBE usages:", usages)
    assert usages[0]["cache_read_input_tokens"] + usages[0]["cache_creation_input_tokens"] > 0
    assert usages[1]["cache_read_input_tokens"] > 0
