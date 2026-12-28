"""g591 (REQ-591, T-591-A-01): a use case is streamed to the UI as soon as it is discovered, even inside a batch.

Amr: "stream use cases even inside the batch as long as a use case is discovered it is streamed to the ui".
The use case generation reply is streamed token by token; each use case row is emitted as its own __inspire_step row the
moment its CSV record closes. A reply cut inside a record is never emitted half-written; the standard call completes the batch
with no duplicate id. The full set and its order equal the non-streamed parse. Later steps address the same card by stream_id.
"""
import copy
import logging
import re
import threading
import types

import pytest

HEADER = ('"No","Name","usecase","type","Analytics Technique","Statement","Solution","Business Value","Beneficiary",'
          '"Sponsor","Tables Involved","High Level Design"')


def _record(i):
    return (f'"UC-{i:02d}","Forecast weekly demand {i}","","Problem","Forecasting","Orders swing, so planners over-stock ""{i}""\nand lose margin.",'
            f'"A forecast model","Less waste","Planner","COO","cat.sch.orders","Aggregate orders by week"')


def _reply(n=5):
    return "```csv\n" + HEADER + "\n" + "\n".join(_record(i) for i in range(1, n + 1)) + "\n```"


def _chunks(text, size):
    return [text[i:i + size] for i in range(0, len(text), size)]


class _Agent:
    def __init__(self, events, stream_text, fallback_text, chunk_size=17):
        self.events, self.stream_text, self.fallback_text, self.chunk_size = events, stream_text, fallback_text, chunk_size
        self.worker_calls = []

    def stream_worker(self, step_name, worker_prompt_path, prompt_vars, temperature_override=None, on_chunk=None):
        for n, chunk in enumerate(_chunks(self.stream_text, self.chunk_size)):
            self.events.append(("chunk", n))
            on_chunk(chunk, lambda text: text)
        self.events.append(("stream_end", None))
        return self.stream_text

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema=None, **kw):
        self.worker_calls.append(step_name)
        self.events.append(("fallback", None))
        return self.fallback_text


def _build(ns, stream_text, fallback_text=None):
    cls = ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("g591")
    obj.session_id = 91
    obj.events = []
    obj.cards = []
    obj.registry_lock = threading.Lock()
    obj.ai_agent = _Agent(obj.events, stream_text, fallback_text if fallback_text is not None else stream_text)
    obj._validate_use_case_tables = lambda rows, schema, prefix: (True, [], list(rows))

    def emit(**kw):
        obj.cards.append(kw)
        obj.events.append(("card", kw["result_json"]["use_cases"][0]["use_case_id"]))
        return len(obj.cards)

    obj._emit_pipeline_status = emit
    return obj


def _full_parse(ns, obj, text):
    raw = ns["clean_csv_response"](text)
    return obj._parse_llm_csv_response(raw, "[full]")


def _reply_for(obj):
    emitted = set()
    raw = obj._generate_use_case_reply({}, 1, "01", [], "[Batch 1]", emitted_ids=emitted)
    return raw, emitted


def test_a_each_use_case_is_emitted_before_the_stream_ends(agent_ns):
    obj = _build(agent_ns, _reply(5))
    raw, emitted = _reply_for(obj)
    assert raw == _reply(5)
    assert len(obj.cards) == 5, [c["step_name"] for c in obj.cards]
    kinds = [e[0] for e in obj.events]
    end = kinds.index("stream_end")
    assert kinds[:end].count("card") == 5, "every row is shown before the stream ends"
    # Amr 29 Nov (AskUserQuestion): each card is emitted in the chunk that closes its record, before the next chunk (no hold-back)
    text, size = _reply(5), obj.ai_agent.chunk_size
    closes = [text.index("\n", text.index(f'"UC-{i:02d}"') + len(_record(i)) - 1) for i in range(1, 6)]
    cards_at = [n for n, e in enumerate(obj.events) if e[0] == "card"]
    for k, close in enumerate(closes):
        after = ("chunk", close // size + 1)
        limit = obj.events.index(after) if after in obj.events else obj.events.index(("stream_end", None))
        assert cards_at[k] < limit, f"card {k + 1} waited past the chunk that closed its record"
    first_card = kinds.index("card")
    assert first_card < end and first_card < len(kinds) - 1
    ids = [c["result_json"]["use_cases"][0]["use_case_id"] for c in obj.cards]
    names = [c["result_json"]["use_cases"][0]["name"] for c in obj.cards]
    assert ids == [f"AI-01-U{i:02d}" for i in range(1, 6)], ids
    assert names == [f"Forecast Weekly Demand {i}" for i in range(1, 6)], "the card shows the parsed (title-cased) name"
    assert all(c["result_json"]["use_cases"][0]["stream_id"] == c["result_json"]["use_cases"][0]["use_case_id"] for c in obj.cards)
    # T-591-ID-01: the streamed row carries `id`, the same value the final list ("final_use_cases") uses: stream_id
    assert [c["result_json"]["use_cases"][0].get("id") for c in obj.cards] == ids
    assert emitted == set(ids)
    assert obj.ai_agent.worker_calls == [], "a complete stream needs no standard call"


def test_b_reply_cut_inside_use_case_4_emits_three_then_the_standard_call_completes_the_rest(agent_ns):
    full = _reply(5)
    cut = full[:full.index('"UC-04"') + 40]
    obj = _build(agent_ns, cut, fallback_text=full)
    raw, emitted = _reply_for(obj)
    assert len(obj.cards) == 3, [c["step_name"] for c in obj.cards]
    assert obj.ai_agent.worker_calls, "a reply cut inside a record falls back to the standard call"
    assert raw == full
    rows = _full_parse(agent_ns, obj, raw)
    assert len(rows) == 5
    renumbered = obj._renumber_batch_rows(rows, 1, "01", emitted)
    ids = [c["result_json"]["use_cases"][0]["use_case_id"] for c in obj.cards]
    assert ids == [f"AI-01-U{i:02d}" for i in range(1, 6)], ids
    assert len(set(ids)) == 5, "no duplicate id"
    assert [r["No"] for r in renumbered] == ids


def test_c_streamed_set_and_order_equal_the_non_streamed_parse(agent_ns):
    obj = _build(agent_ns, _reply(5))
    raw, emitted = _reply_for(obj)
    rows = _full_parse(agent_ns, obj, raw)
    renumbered = obj._renumber_batch_rows(copy.deepcopy(rows), 1, "01", emitted)
    streamed = [c["result_json"]["use_cases"][0] for c in obj.cards]
    assert len(obj.cards) == 5, "renumbering after a complete stream emits nothing twice"
    assert [s["use_case_id"] for s in streamed] == [r["No"] for r in renumbered]
    assert [s["name"] for s in streamed] == [r["Name"] for r in rows]
    assert [s["statement"] for s in streamed] == [r["Statement"] for r in rows]


def test_d_a_later_scored_update_addresses_the_same_card(agent_ns):
    obj = _build(agent_ns, _reply(5))
    raw, emitted = _reply_for(obj)
    rows = obj._renumber_batch_rows(_full_parse(agent_ns, obj, raw), 1, "01", emitted)
    second = rows[1]
    second["Value"], second["Priority"] = 7.5, 8.0
    second["No"] = "AI-05-U02"  # the portfolio renumbering later changes No; stream_id keeps the card
    later = obj._build_use_case_step_payload(second)
    first_card = obj.cards[1]["result_json"]["use_cases"][0]
    assert later["stream_id"] == first_card["stream_id"] == "AI-01-U02"
    assert later["value_score"] == 7.5
    assert len({c["result_json"]["use_cases"][0]["stream_id"] for c in obj.cards}) == len(obj.cards) == 5


def test_must_keep_stream_failure_falls_back_with_no_card_lost(agent_ns):
    obj = _build(agent_ns, _reply(5))

    def boom(*a, **kw):
        raise RuntimeError("endpoint does not stream")

    obj.ai_agent.stream_worker = boom
    raw, emitted = _reply_for(obj)
    assert raw == _reply(5) and obj.cards == [] and obj.ai_agent.worker_calls
    rows = _full_parse(agent_ns, obj, raw)
    obj._renumber_batch_rows(rows, 1, "01", emitted)
    assert len(obj.cards) == 5, "the standard path still shows every card, once"
