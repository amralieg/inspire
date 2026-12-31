"""C65-STREAM-DICTJOIN / REQ-590: the use case stream reads text from str, dict block and list-of-block deltas."""
import json
import logging

import pytest

CSV = 'No,Name\n"1","Alpha"\n"2","Beta"\n'


def _sse(deltas):
    lines = [b"data: " + json.dumps({"choices": [{"delta": {"content": d}}]}).encode() + b"\n" for d in deltas]
    return b"".join(lines) + b"data: [DONE]\n"


class _Reply:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        return iter([self.data])

    def __exit__(self, *a):
        return False


def _run(ns, monkeypatch, deltas):
    cls = ns["AIAgent"]
    agent = cls.__new__(cls)
    agent.logger = logging.getLogger("c65")
    seen = []
    for name in ("_build_started_status", "_build_success_status"):
        monkeypatch.setattr(cls, name, lambda self, *a, **k: ("m", {}), raising=False)
    monkeypatch.setattr(cls, "_emit_status", lambda self, **k: None, raising=False)
    monkeypatch.setattr(cls, "_end_attempt", lambda self, *a, **k: None, raising=False)
    monkeypatch.setattr(cls, "_load_and_format_prompt", lambda self, p, v: "prompt", raising=False)
    monkeypatch.setattr(cls, "_llm_request_params", lambda self, *a, **k: (100, None, None, None), raising=False)
    monkeypatch.setattr(cls, "_gate", lambda self: type("G", (), {"mask": lambda s, t: (t, {})})(), raising=False)
    agent._manager = type("M", (), {"build_full_cascade": lambda s, p: [{"llm_endpoint_name": "e"}],
                                    "record_call": lambda s, e: None})()
    client = type("C", (), {"api_client": type("A", (), {"do": lambda s, *a, **k: {"contents": _Reply(_sse(deltas))}})()})()
    monkeypatch.setitem(ns, "_llm_chat_client", lambda t: client)
    monkeypatch.setitem(ns, "_llm_chat_route", lambda e, b: ("/x", b))
    monkeypatch.setitem(ns, "step_ledger_call", lambda *a, **k: None)
    monkeypatch.setitem(ns, "chat_usage", lambda f: None)
    monkeypatch.setitem(ns, "extract_honesty_score", lambda t, l: (None, None, t))
    out = agent.stream_worker("s", "p", {}, on_chunk=lambda d, clean: seen.append(d))
    return out, seen


@pytest.mark.parametrize("deltas", [
    ["No,Name\n", "\"1\",\"Alpha\"\n"],                                                   # must-keep: plain str
    [{"type": "text", "text": "No,Name\n"}, {"type": "text", "text": "\"1\",\"Alpha\"\n"}],   # dict blocks
    [[{"type": "text", "text": "No,Name\n"}], [{"type": "text", "text": "\"1\",\"Alpha\"\n"}, "ignored-str-ok"]],
])
def test_stream_assembles_text_without_fallback(agent_ns, monkeypatch, deltas):
    out, seen = _run(agent_ns, monkeypatch, deltas)
    assert out.startswith('No,Name\n"1","Alpha"\n')
    assert all(isinstance(d, str) for d in seen) and seen


def test_chat_content_text_shapes(agent_ns):
    f = agent_ns["chat_content_text"]
    assert f(None) == "" and f("a") == "a"
    assert f({"type": "text", "text": "a"}) == "a"
    assert f([{"type": "text", "text": "a"}, {"type": "image"}, "b"]) == "ab"
