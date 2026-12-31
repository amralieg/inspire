"""REQ-592 c40 prompt caching by design (Amr, 29 Nov 2026): every Inspire LLM call sends a byte-stable prefix,
then a cache_control ephemeral breakpoint, then the volatile tail, over the serving-endpoint chat API
(ai_query with one flat text cannot cache). Usage parsing records cache read and write tokens per call."""
import logging
import re
import types

import pytest

from v120_artifacts_support import CapturingLogger
from v120_runtime_llm_client_test import _agent

PLACEHOLDER = re.compile(r"(?<!\{)\{([A-Za-z_][A-Za-z0-9_]*)\}(?!\})")
VOLATILE_TEXT = (
    re.compile(r"\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}"),  # timestamps
    re.compile(r"\b[0-9a-f]{32}\b"),  # uuid hex
    re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b"),  # uuid
)


def _templates(ns):
    return {k: str(v) for k, v in dict(ns["PROMPT_TEMPLATES"]).items()}


def test_every_template_has_exactly_one_cache_break(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    missing = sorted(k for k, t in _templates(agent_ns).items() if t.count(marker) != 1)
    assert not missing, f"templates without exactly one cache break: {missing}"


def test_lint_no_volatile_content_before_the_cache_break(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    bad = {}
    for key, text in _templates(agent_ns).items():
        prefix = text.split(marker, 1)[0]
        found = sorted(set(PLACEHOLDER.findall(prefix)))
        found += [p.pattern for p in VOLATILE_TEXT if p.search(prefix)]
        if found:
            bad[key] = found
    assert not bad, f"volatile placeholders or values in the cached prefix: {bad}"


def _vars(text, tag):
    return {name: f"{tag}_{name}_{tag * 3}" for name in set(PLACEHOLDER.findall(text))}


def test_prefix_bytes_identical_across_two_different_inputs(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    templates = _templates(agent_ns)
    agent = agent_ns["AIAgent"](spark=None, logger=logging.getLogger("c40"), prompt_templates=templates,
                                default_timeout_seconds=30, max_retry_attempts=0)
    differs = []
    for key, text in templates.items():
        a = agent._load_and_format_prompt(key, _vars(text, "A"))
        b = agent._load_and_format_prompt(key, _vars(text, "B"))
        pa, pb = a.split(marker, 1)[0], b.split(marker, 1)[0]
        if pa.encode("utf-8") != pb.encode("utf-8") or not pa.strip():
            differs.append(key)
    assert not differs, f"prefix differs across inputs or is empty: {differs}"


def test_split_and_messages_put_the_breakpoint_after_the_prefix(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    assert agent_ns["split_cacheable_prompt"](f"STABLE{marker}TAIL") == ("STABLE", "TAIL")
    assert agent_ns["split_cacheable_prompt"]("NO MARKER") == ("", "NO MARKER")
    messages = agent_ns["cacheable_chat_messages"](f"STABLE{marker}TAIL")
    blocks = messages[-1]["content"]
    assert blocks[0] == {"type": "text", "text": "STABLE", "cache_control": {"type": "ephemeral"}}
    assert blocks[1] == {"type": "text", "text": "TAIL"}
    plain = agent_ns["cacheable_chat_messages"]("NO MARKER")[-1]["content"]
    assert plain == [{"type": "text", "text": "NO MARKER"}]
    breakpoints = sum(1 for m in messages for b in m["content"] if "cache_control" in b)
    assert 1 <= breakpoints <= 4


@pytest.mark.parametrize("usage, expected", [
    ({"input_tokens": 40, "output_tokens": 7, "cache_read_input_tokens": 900, "cache_creation_input_tokens": 100},
     {"input_tokens": 40, "output_tokens": 7, "cache_read_input_tokens": 900, "cache_creation_input_tokens": 100}),
    ({"prompt_tokens": 1040, "completion_tokens": 7, "cache_read_input_tokens": 900, "cache_creation_input_tokens": 0},
     {"input_tokens": 1040, "output_tokens": 7, "cache_read_input_tokens": 900, "cache_creation_input_tokens": 0}),
    ({"prompt_tokens": 50, "completion_tokens": 3, "prompt_tokens_details": {"cached_tokens": 30}},
     {"input_tokens": 50, "output_tokens": 3, "cache_read_input_tokens": 30, "cache_creation_input_tokens": 0}),
    ({}, {"input_tokens": 0, "output_tokens": 0, "cache_read_input_tokens": 0, "cache_creation_input_tokens": 0}),
])
def test_usage_parsing_records_cache_read_and_creation(agent_ns, usage, expected):
    assert agent_ns["parse_cache_usage"]({"usage": usage}) == expected


class _NoSpark:
    def sql(self, *a, **k):
        raise AssertionError("an LLM call must not go through spark.sql ai_query")

    def addTag(self, tag):
        return None

    def removeTag(self, tag):
        return None

    def interruptTag(self, tag):
        return None


def _fake_invoke(sent, usage):
    def invoke(endpoint, body, timeout_seconds=None):
        sent.append((endpoint, body))
        return {"choices": [{"message": {"role": "assistant", "content": "the answer"}}], "usage": usage}
    return invoke


def test_transport_sends_chat_body_with_cache_control_not_ai_query(agent_ns, monkeypatch):
    sent = []
    monkeypatch.setitem(agent_ns, "_llm_chat_invoke", _fake_invoke(sent, {"cache_read_input_tokens": 5}))
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    rows = agent_ns["_ai_query_rows"](_NoSpark(), "ep-claude", f"STABLE{marker}TAIL", 321, temperature=0.2,
                                      response_format='{"type":"object"}', logger=logging.getLogger("c40"))
    assert rows[0].ai_response == "the answer"
    endpoint, body = sent[0]
    assert endpoint == "ep-claude" and body["max_tokens"] == 321 and body["temperature"] == 0.2
    assert "response_format" in body
    blocks = body["messages"][-1]["content"]
    assert blocks[0]["cache_control"] == {"type": "ephemeral"} and blocks[0]["text"] == "STABLE"
    assert blocks[1]["text"] == "TAIL" and "cache_control" not in blocks[1]


def test_call_logs_cache_tokens_per_call(agent_ns, monkeypatch):
    sent = []
    usage = {"input_tokens": 40, "output_tokens": 7, "cache_read_input_tokens": 900, "cache_creation_input_tokens": 100}
    monkeypatch.setitem(agent_ns, "_llm_chat_invoke", _fake_invoke(sent, usage))
    logger = CapturingLogger()
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    agent_ns["_ai_query_rows"](_NoSpark(), "ep-claude", f"S{marker}T", 64, logger=logger)
    lines = [m for _lvl, m in logger.records if "[PROMPT-CACHE]" in m]
    assert lines and "read=900" in lines[0] and "write=100" in lines[0] and "ep-claude" in lines[0]


def test_step_ledger_records_cache_tokens(agent_ns):
    names = [n for n, _ in agent_ns["STEP_LEDGER_COLUMNS"]]
    assert "cache_read_tokens" in names and "cache_write_tokens" in names
    assert "cache_read" in agent_ns["StepLedger"].record_call.__code__.co_varnames
    assert "cache_write" in agent_ns["StepLedger"].record_call.__code__.co_varnames


def test_chat_client_sets_timeouts_on_the_sdk_config_not_the_constructor(agent_ns, monkeypatch):
    """databricks-sdk WorkspaceClient takes no timeout kwargs; they are Config attributes."""
    made = []

    class Recorder:
        def __init__(self, **kwargs):
            made.append((type(self).__name__, kwargs))

    monkeypatch.setitem(agent_ns, "WorkspaceClient", type("WorkspaceClient", (Recorder,), {}))
    monkeypatch.setitem(agent_ns, "Config", type("Config", (Recorder,), {}))
    monkeypatch.setitem(agent_ns, "_LLM_CHAT_CLIENTS", {})
    agent_ns["_llm_chat_client"](120)
    assert [name for name, _ in made] == ["Config", "WorkspaceClient"], made
    assert made[0][1]["http_timeout_seconds"] == 120 and set(made[0][1]) == {"http_timeout_seconds", "retry_timeout_seconds"}
    assert 10 <= made[0][1]["retry_timeout_seconds"] <= 120, "C67-LLM-RETRY1S: a 1 s SDK retry window turns one transient 429/5xx into 'Timed out after 0:00:01'"
    assert set(made[1][1]) == {"config"} and type(made[1][1]["config"]).__name__ == "Config"


@pytest.mark.parametrize("endpoint, path, model", [
    ("system.ai.claude-sonnet-4-6", "/ai-gateway/mlflow/v1/chat/completions", "system.ai.claude-sonnet-4-6"),
    ("databricks-claude-sonnet-4-6", "/serving-endpoints/databricks-claude-sonnet-4-6/invocations", None),
])
def test_chat_invoke_routes_system_ai_models_through_unity_gateway(agent_ns, monkeypatch, endpoint, path, model):
    """REQ-422 names (system.ai.<model>) are Unity Gateway model services; serving endpoints keep /invocations."""
    sent = []
    api = types.SimpleNamespace(do=lambda method, url, body=None, headers=None: sent.append((method, url, body)) or {})
    monkeypatch.setitem(agent_ns, "_llm_chat_client", lambda timeout_seconds: types.SimpleNamespace(api_client=api))
    body = {"messages": [{"role": "user", "content": [{"type": "text", "text": "hi"}]}], "max_tokens": 8}
    agent_ns["_llm_chat_invoke"](endpoint, body)
    method, url, sent_body = sent[0]
    assert method == "POST" and url == path and sent_body.get("model") == model
    assert not model or path == agent_ns["UNITY_GATEWAY_MLFLOW_PATH"] + "/chat/completions"
    assert "model" not in body


def test_picture_check_calls_a_system_ai_model_through_unity_gateway(agent_ns, monkeypatch):
    """The vision call sends to the same route as _llm_chat_invoke: a system.ai roster name is never an /invocations path."""
    from v120_artifacts_support import FakeSpark
    from v140_implement_test import _inspire
    from v165_vibe_audit_gaps_test import ASSET, YES, _image_round, _roster
    import json
    _roster(agent_ns, monkeypatch, [{"name": "a", "llm_endpoint_name": "system.ai.claude-sonnet-4-6", "type": "thinker",
                                     "size": "large", "order": 1, "enabled": True}])
    inst, sent = _inspire(agent_ns, FakeSpark()), []
    inst._implement_api = lambda method, path, body=None, query=None: sent.append((path, body)) or {
        "choices": [{"message": {"content": json.dumps(YES)}}]}
    assert _image_round(inst)["checks"][ASSET][0]["status"] == "done"
    assert [(path, body.get("model")) for path, body in sent] == [("/ai-gateway/mlflow/v1/chat/completions", "system.ai.claude-sonnet-4-6")]


@pytest.mark.parametrize("endpoint, path, model", [
    ("system.ai.claude-sonnet-4-6", "/ai-gateway/mlflow/v1/chat/completions", "system.ai.claude-sonnet-4-6"),
    ("databricks-claude-sonnet-4-6", "/serving-endpoints/databricks-claude-sonnet-4-6/invocations", None),
])
def test_stream_worker_sends_cacheable_messages_through_the_chat_route(agent_ns, monkeypatch, endpoint, path, model):
    """REQ-591 stream: same prompt shape (cache_control, no literal break marker) and same route as _llm_chat_invoke."""
    from g591_stream_worker_test import _agent, _sse, _split_mid_line
    agent = _agent(agent_ns, monkeypatch, _split_mid_line(_sse(["hello ", "world\n"])), [])
    agent._manager.build_full_cascade = lambda prompt_name: [{"llm_endpoint_name": endpoint}]
    agent._load_and_format_prompt = lambda path_, vars_: "STABLE" + agent_ns["PROMPT_CACHE_BREAK"] + "TAIL"
    sent = []
    inner = agent_ns["_llm_chat_client"](30).api_client.do
    api = types.SimpleNamespace(do=lambda method, url, body=None, headers=None, raw=False: sent.append((method, url, body, headers)) or inner())
    monkeypatch.setitem(agent_ns, "_llm_chat_client", lambda timeout_seconds: types.SimpleNamespace(api_client=api))
    agent.stream_worker("S", "P", {})
    method, url, body, headers = sent[0]
    assert method == "POST" and url == path and body.get("model") == model
    assert body["stream"] is True and headers["Accept"] == "text/event-stream"
    blocks = body["messages"][-1]["content"]
    assert blocks[0]["cache_control"] == {"type": "ephemeral"}
    assert not any(agent_ns["PROMPT_CACHE_BREAK"] in b["text"] for b in blocks)


def test_stream_worker_records_the_final_chunk_usage_in_the_step_ledger(agent_ns, monkeypatch):
    import json
    from g591_stream_worker_test import _agent, _sse
    usage = {"cache_read_input_tokens": 7, "prompt_tokens": 9}
    raw = _sse(["hello\n"])[:-len(b"data: [DONE]\n\n")] + b"data: " + json.dumps({"choices": [], "usage": usage}).encode() + b"\n\n"
    agent, seen = _agent(agent_ns, monkeypatch, [raw], []), []
    monkeypatch.setitem(agent_ns, "step_ledger_call", lambda *a, **k: seen.append(k.get("usage")))
    agent.stream_worker("S", "P", {})
    assert seen and seen[0]["cache_read_input_tokens"] == 7


def _stream_ledger_row(agent_ns, monkeypatch, usage_chunk):
    import json
    from g591_stream_worker_test import _agent, _sse
    raw = _sse(["hello ", "world\n"])
    if usage_chunk is not None:
        raw = raw[:-len(b"data: [DONE]\n\n")] + b"data: " + json.dumps({"choices": [], "usage": usage_chunk}).encode() + b"\n\ndata: [DONE]\n\n"
    ledger = agent_ns["StepLedger"](None, logging.getLogger("c40"), "db", 1)
    monkeypatch.setattr(agent_ns["StepLedger"], "active", ledger)
    agent = _agent(agent_ns, monkeypatch, [raw], [])
    agent._load_and_format_prompt = lambda path_, vars_: "STABLE" + agent_ns["PROMPT_CACHE_BREAK"] + "TAIL"
    agent.stream_worker("S", "P", {})
    entry = next(iter(ledger._entries.values()))
    return ledger._row(entry, 0.0)


def test_stream_without_a_usage_chunk_falls_back_to_the_char_estimate(agent_ns, monkeypatch):
    row = _stream_ledger_row(agent_ns, monkeypatch, None)
    assert row["tokens_estimated"] is True
    assert row["tokens_out"] == (len("hello world\n") + 3) // 4 and row["tokens_in"] > 1


def test_stream_usage_counts_uncached_input_and_estimates_missing_output(agent_ns, monkeypatch):
    usage = {"prompt_tokens": 10965, "cache_read_input_tokens": 10950, "completion_tokens": None}
    row = _stream_ledger_row(agent_ns, monkeypatch, usage)
    assert row["tokens_in"] == 15 and row["tokens_out"] == (len("hello world\n") + 3) // 4
    assert row["tokens_estimated"] is True and row["cache_read_tokens"] == 10950
