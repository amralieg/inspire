import json
import os
import sys
import threading

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from v120_integration_test import _inspire, _rendering_agent  # noqa: E402

HEADER = '"Table Name","Classification","Data Category","Business Score","Reason"'


def _estate():
    rows = []
    for c in range(2):
        for s in range(3):
            for t in ("orders", "customers", "products", "audit_log", "events_tmp", "orders_backup"):
                rows.append((f"cat{c}", f"sch{s}", t, "id", "bigint", ""))
    return rows


def test_initial_classification_sends_only_unclear_tables_to_the_fast_endpoint(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["TECHNICAL_CONTEXT"], "fast_chat_endpoints", ["fast-haiku", "fast-other"])
    calls, lock = [], threading.Lock()

    def respond(path, prompt_vars, skip_cache):
        tables = [ln.split("`")[1:6:2] for ln in prompt_vars["tables_markdown"].splitlines()]
        return HEADER + "\n" + "\n".join(f'"{".".join(t)}","BUSINESS","MASTER","80","x"' for t in tables)

    agent = _rendering_agent(agent_ns, respond)
    plain = agent.run_worker

    def run_worker(step_name, worker_prompt_path, prompt_vars, response_schema=None, **kw):
        with lock:
            calls.append((worker_prompt_path, kw.get("model_override"), prompt_vars["tables_markdown"]))
        return plain(step_name, worker_prompt_path, prompt_vars, response_schema, **kw)

    agent.run_worker = run_worker
    obj = _inspire(agent_ns, ai_agent=agent)
    obj._read_app_table_labels = lambda: {}
    obj._get_generation_instruction_for_prompt = lambda name: ""
    obj._get_business_context_fallback = lambda: "ctx"
    obj._table_matches_ignore = lambda *a: False
    obj.set_table_classification = lambda *a, **k: None
    rows = _estate()
    out = obj._filter_business_tables_with_batching(rows, "ctx", "I", "Aggressive")
    assert calls
    assert {c[0] for c in calls} == {"FILTER_BUSINESS_TABLES_PROMPT"}
    assert {c[1] for c in calls} == {"fast-haiku"}
    sent = "\n".join(c[2] for c in calls)
    assert "orders`" in sent and "audit_log" not in sent and "events_tmp" not in sent and "orders_backup" not in sent
    assert obj.table_classification_status["cat0.sch0.audit_log"] == "rule"
    assert obj.table_classification_status["cat0.sch0.orders"] != "rule"
