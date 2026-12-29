"""g591c (REQ-591, T-591-A-01): the REAL AIAgent.stream_worker keeps the gate, the AI log and the call count of the ai_query path.

D1 no hold-back: CsvRecordSplitter releases a record the moment its newline arrives.
D2 masking: the reply is unmasked, and the clean() given to on_chunk unmasks too.
D3 AI log: one attempt row per streamed call (success or failed) and one record_call.
"""
import json
import sys
import types

import pytest

TOKEN = "⟦M1⟧"


class _Gate:
    def mask(self, prompt):
        return prompt + " " + TOKEN, {TOKEN: "1234"}


class _Reply:
    def __init__(self, blocks):
        self.blocks = blocks

    def __enter__(self):  # the SDK's _StreamingResponse: a context manager whose __iter__ yields the raw chunks
        return self

    def __exit__(self, *exc):
        return False

    def __iter__(self):
        yield from self.blocks


def _sse(deltas, error_after=None):
    out = b""
    for n, d in enumerate(deltas):
        if error_after is not None and n == error_after:
            raise RuntimeError("sse error")
        out += b"data: " + json.dumps({"choices": [{"delta": {"content": d}}]}).encode() + b"\n\n"
    return out + b"data: [DONE]\n\n"


class _Manager:
    def __init__(self):
        self.calls = []

    def build_full_cascade(self, prompt_name):
        return [{"llm_endpoint_name": "ep-test"}]

    def record_call(self, model):
        self.calls.append(model)


def _agent(ns, monkeypatch, blocks, rows):
    rec = ns["AILogRecorder"]()
    rec.attach(5, rows.append)
    monkeypatch.setitem(ns, "AILOG_RECORDER", rec)
    cls = ns["AIAgent"]
    agent = cls.__new__(cls)
    agent.logger = types.SimpleNamespace(**{n: (lambda *a, **k: None) for n in ("info", "warning", "debug", "error")})
    agent._manager = _Manager()
    agent.ai_gate = _Gate()
    agent._build_started_status = lambda *a, **k: ("m", {})
    agent._build_success_status = lambda *a, **k: ("m", {})
    agent._emit_status = lambda *a, **k: None
    agent._end_attempt = lambda *a, **k: None
    agent._load_and_format_prompt = lambda path, vars_: "a prompt with 1234 inside"
    agent._llm_request_params = lambda *a, **k: (100, None, None, None)

    class _Api:
        def do(self, *a, **k):
            return {"contents": _Reply(blocks)}

    class _WS:
        api_client = _Api()

    sdk = types.ModuleType("databricks.sdk")
    sdk.WorkspaceClient = _WS
    monkeypatch.setitem(sys.modules, "databricks.sdk", sdk)
    monkeypatch.setitem(ns, "_llm_chat_client", lambda timeout_seconds: _WS)
    return agent


def _split_mid_line(raw):
    cut = raw.index(b"data:", 20) + 9
    return [raw[:cut], raw[cut:]]


def test_a_reply_and_chunks_are_unmasked(agent_ns, monkeypatch):
    rows = []
    raw = _sse([f"value {TOKEN} ", "ends here\n"])
    agent = _agent(agent_ns, monkeypatch, _split_mid_line(raw), rows)
    seen = []
    text = agent.stream_worker("S", "P", {}, on_chunk=lambda d, clean: seen.append(clean(d)))
    assert "1234" in text and TOKEN not in text
    assert seen and all(TOKEN not in s for s in seen) and "1234" in "".join(seen)


def test_b_one_ailog_row_and_one_record_call(agent_ns, monkeypatch):
    rows = []
    agent = _agent(agent_ns, monkeypatch, _split_mid_line(_sse(["hello ", "world\n"])), rows)
    agent.stream_worker("S", "P", {})
    assert len(rows) == 1, rows
    assert rows[0]["status"] == "success" and rows[0]["endpoint"] == "ep-test" and rows[0]["prompt"] == "P"
    assert agent._manager.calls == ["ep-test"]


def test_c_sse_error_raises_and_the_row_says_failed(agent_ns, monkeypatch):
    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            yield _sse(["partial "])[:-len(b"data: [DONE]\n\n")]
            raise RuntimeError("sse error")

    agent = _agent(agent_ns, monkeypatch, [], rows)
    sdk = sys.modules["databricks.sdk"]
    monkeypatch.setattr(sdk.WorkspaceClient.api_client, "do", lambda *a, **k: {"contents": _Boom([])})
    with pytest.raises(RuntimeError):
        agent.stream_worker("S", "P", {})
    assert [r["status"] for r in rows] == ["failed", "exhausted"] and rows[0]["request_id"] == rows[1]["request_id"], rows
    assert agent._manager.calls == ["ep-test"]


def test_e_a_failed_stream_closes_its_request_so_the_ai_log_self_check_terminates(agent_ns, monkeypatch):
    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            raise RuntimeError("sse error")
            yield

    agent = _agent(agent_ns, monkeypatch, [], rows)
    sys.modules["databricks.sdk"].WorkspaceClient.api_client.do = lambda *a, **k: {"contents": _Boom([])}
    with pytest.raises(RuntimeError):
        agent.stream_worker("S", "P", {})
    check = agent_ns["AILOG_RECORDER"].self_check({})
    assert check["checks"]["every_request_terminates"], check
    assert check["requests"] == 1 and check["checks"]["unique_request_attempt"], check


def test_d_splitter_releases_each_record_at_its_newline(agent_ns):
    s = agent_ns["CsvRecordSplitter"]()
    assert s.feed('"a","b"\n"c",') == ['"a","b"']
    assert s.feed('"d"\n') == ['"c","d"']
    assert s.feed('"e","f"') == []
    assert s.finish() == ['"e","f"']


def test_f_a_stream_that_falls_back_to_the_standard_call_still_closes_its_own_request(agent_ns, monkeypatch):
    import logging
    import threading

    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            raise RuntimeError("sse error")
            yield

    agent = _agent(agent_ns, monkeypatch, [], rows)
    monkeypatch.setattr(sys.modules["databricks.sdk"].WorkspaceClient.api_client, "do", lambda *a, **k: {"contents": _Boom([])})
    agent.run_worker = lambda **kw: "ok"
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("g591f")
    obj.session_id = 91
    obj.registry_lock = threading.Lock()
    obj.ai_agent = agent
    obj._validate_use_case_tables = lambda rows_, schema, prefix: (True, [], list(rows_))
    obj._emit_pipeline_status = lambda **kw: 1
    assert obj._generate_use_case_reply({}, 1, "01", [], "[Batch 1]", emitted_ids=set()) == "ok"
    check = agent_ns["AILOG_RECORDER"].self_check({})
    assert check["checks"]["every_request_terminates"], (check, rows)
    assert [r["status"] for r in rows] == ["failed", "exhausted"] and rows[0]["request_id"] == rows[1]["request_id"], rows


def test_d_a_failed_stream_in_the_use_case_reply_leaves_every_request_with_one_terminal_row(agent_ns, monkeypatch):
    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            raise RuntimeError("sse error")
            yield

    agent = _agent(agent_ns, monkeypatch, [], rows)
    monkeypatch.setattr(sys.modules["databricks.sdk"].WorkspaceClient.api_client, "do", lambda *a, **k: {"contents": _Boom([])})
    agent.run_worker = lambda **k: ""
    owner = agent_ns["DatabricksInspire"].__new__(agent_ns["DatabricksInspire"])
    owner.logger, owner.ai_agent = agent.logger, agent
    owner._parse_llm_csv_response = lambda *a, **k: []
    owner._generate_use_case_reply({}, 1, "b", [], "p", set())
    check = agent_ns["AILOG_RECORDER"].self_check({})
    terminal = [r for r in rows if r["status"] in ("success", "exhausted")]
    assert check["checks"]["every_request_terminates"], (check, rows)
    assert [r["status"] for r in rows] == ["failed", "exhausted"] and len(terminal) == 1, rows


def test_req_1566_every_request_has_exactly_one_terminal_entry_and_terminal_failures_never_exceed_requests(agent_ns, monkeypatch):
    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            raise RuntimeError("sse error")
            yield

    agent = _agent(agent_ns, monkeypatch, [], rows)
    sys.modules["databricks.sdk"].WorkspaceClient.api_client.do = lambda *a, **k: {"contents": _Boom([])}
    for _ in range(3):
        with pytest.raises(RuntimeError):
            agent.stream_worker("S", "P", {})
    by_request = {}
    for r in rows:
        by_request.setdefault(r["request_id"], []).append(r["status"])
    terminal = {rid: [s for s in statuses if s in ("success", "exhausted")] for rid, statuses in by_request.items()}
    assert len(by_request) == 3
    assert all(len(t) == 1 for t in terminal.values()), terminal
    assert sum(1 for t in terminal.values() if t == ["exhausted"]) <= len(by_request)
    check = agent_ns["AILOG_RECORDER"].self_check({})
    assert check["requests"] == len(by_request) and check["checks"]["every_request_terminates"], check


def test_req_1566_non_success_requests_never_exceed_requests_and_each_failed_request_logs_two_non_success_rows(agent_ns, monkeypatch):
    rows = []

    class _Boom(_Reply):
        def __iter__(self):
            raise RuntimeError("sse error")
            yield

    agent = _agent(agent_ns, monkeypatch, [], rows)
    sys.modules["databricks.sdk"].WorkspaceClient.api_client.do = lambda *a, **k: {"contents": _Boom([])}
    for _ in range(3):
        with pytest.raises(RuntimeError):
            agent.stream_worker("S", "P", {})
    check = agent_ns["AILOG_RECORDER"].self_check({})
    assert check["requests"] == 3
    assert check["non_success_requests"] == 3 <= check["requests"], check
    assert check["non_success"] == 6 and check["non_success"] == 2 * check["non_success_requests"], check
