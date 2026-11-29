"""REQ-592 live probe (c): two chat calls that share one prefix; the second reads it from the cache.
Runs only when INSPIRE_LIVE_PROFILE (a Databricks CLI profile) and INSPIRE_LIVE_ENDPOINT (comma-separated Claude
serving endpoints or system.ai model services) are set. The prefix is about 6,000 tokens: prefixes under the model
minimum (about 1,024 to 4,096 tokens) silently do not cache. The offline loader stubs the SDK, so the probe swaps the
real WorkspaceClient and Config into the agent namespace."""
import os
import sys

import pytest

import _nbload

PROFILE = os.environ.get("INSPIRE_LIVE_PROFILE")
ENDPOINTS = [e.strip() for e in os.environ.get("INSPIRE_LIVE_ENDPOINT", "").split(",") if e.strip()]

pytestmark = pytest.mark.skipif(not (PROFILE and ENDPOINTS), reason="live probe: set INSPIRE_LIVE_PROFILE and INSPIRE_LIVE_ENDPOINT")


def _real_sdk():
    with _nbload.sdk_modules_restored():
        for name in [n for n in sys.modules if n == "databricks" or n.startswith("databricks.")]:
            del sys.modules[name]
        from databricks.sdk import WorkspaceClient
        from databricks.sdk.config import Config
    return WorkspaceClient, Config


@pytest.mark.parametrize("endpoint", ENDPOINTS or ["unset"])
def test_second_call_with_same_prefix_reads_the_cache(agent_ns, monkeypatch, endpoint):
    monkeypatch.setenv("DATABRICKS_CONFIG_PROFILE", PROFILE)
    monkeypatch.setenv("DATABRICKS_CONFIG_FILE", os.path.expanduser("~/.databrickscfg"))  # conftest isolates it offline
    client, config = _real_sdk()
    monkeypatch.setitem(agent_ns, "WorkspaceClient", client)
    monkeypatch.setitem(agent_ns, "Config", config)
    monkeypatch.setitem(agent_ns, "_LLM_CHAT_CLIENTS", {})
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    rules = "\n".join(f"Rule {i:04d}: keep every answer short, factual and in plain words." for i in range(600))
    prefix = "You answer questions about a list of rules.\n" + rules
    usages = []
    for tail in ("Question: how many words are in rule 0001?", "Question: what does rule 0599 say?"):
        body = {"messages": agent_ns["cacheable_chat_messages"](prefix + marker + tail), "max_tokens": 32}
        usages.append(agent_ns["parse_cache_usage"](agent_ns["_llm_chat_invoke"](endpoint, body, timeout_seconds=120)))
    print("PROBE", endpoint, "usages:", usages)
    assert usages[0]["cache_read_input_tokens"] + usages[0]["cache_creation_input_tokens"] > 0
    assert usages[1]["cache_read_input_tokens"] > 0


@pytest.mark.parametrize("endpoint", ENDPOINTS or ["unset"])
def test_stream_worker_streams_two_calls_with_one_prefix(agent_ns, monkeypatch, endpoint):
    """REQ-591: the real AIAgent.stream_worker over the real SDK streams text deltas on this route; usage of the final chunk is shown."""
    import json
    import types
    from g591_stream_worker_test import _agent
    monkeypatch.setenv("DATABRICKS_CONFIG_PROFILE", PROFILE)
    monkeypatch.setenv("DATABRICKS_CONFIG_FILE", os.path.expanduser("~/.databrickscfg"))
    client, config = _real_sdk()
    monkeypatch.setitem(agent_ns, "WorkspaceClient", client)
    monkeypatch.setitem(agent_ns, "Config", config)
    monkeypatch.setitem(agent_ns, "_LLM_CHAT_CLIENTS", {})
    real_client = agent_ns["_llm_chat_client"]
    agent = _agent(agent_ns, monkeypatch, [], [])
    agent._manager.build_full_cascade = lambda prompt_name: [{"llm_endpoint_name": endpoint}]
    agent._llm_request_params = lambda *a, **k: (32, None, None, None)
    agent.ai_gate = types.SimpleNamespace(mask=lambda p: (p, {}))
    usages = []

    def tee(timeout_seconds):
        do = real_client(timeout_seconds).api_client.do

        def spy(*a, **k):
            reply = do(*a, **k)
            body = reply["contents"]

            class Tee:
                def __enter__(self):
                    body.__enter__()
                    return self

                def __exit__(self, *exc):
                    return body.__exit__(*exc)

                def __iter__(self):
                    for block in body:
                        for line in block.decode("utf-8", "replace").splitlines():
                            if line.startswith("data:") and '"usage"' in line:
                                usages.append(json.loads(line[5:]).get("usage"))
                        yield block
            return {"contents": Tee()}
        return types.SimpleNamespace(api_client=types.SimpleNamespace(do=spy))
    monkeypatch.setitem(agent_ns, "_llm_chat_client", tee)
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    rules = "\n".join(f"Rule {i:04d}: keep every answer short, factual and in plain words." for i in range(600))
    prefix = "You answer questions about a list of rules.\n" + rules
    for tail in ("Question: how many words are in rule 0001?", "Question: what does rule 0599 say?"):
        agent._load_and_format_prompt = lambda path, vars_, tail=tail: prefix + marker + tail
        deltas = []
        text = agent.stream_worker("S", "P", {}, on_chunk=lambda d, clean: deltas.append(d))
        print("STREAM", endpoint, "deltas:", len(deltas), "text:", text[:60].replace("\n", " "))
        assert text.strip() and deltas
    print("STREAM", endpoint, "final-chunk usage:", usages or "none in stream")
