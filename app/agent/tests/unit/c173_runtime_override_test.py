import json


def _reader(value):
    return lambda name, default="": value if name == "runtime_override" else default


def test_default_is_unchanged_without_the_override(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "inspire_widget", _reader(""))
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    assert agent_ns["runtime_setting"]("app_table_labels") is runtime["app_table_labels"]
    assert agent_ns["runtime_setting"]("ai_call_context_fill_max") == runtime["ai_call_context_fill_max"]
    assert agent_ns["context_budget_chars"](100000) == int(100000 * runtime["ai_call_context_fill_max"] * 3.2)


def test_the_run_parameter_overrides_the_two_variants(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "inspire_widget", _reader(json.dumps({"app_table_labels": False, "ai_call_context_fill_max": 0.9})))
    assert agent_ns["runtime_setting"]("app_table_labels") is False
    assert agent_ns["context_budget_chars"](100000) == int(100000 * 0.9 * 3.2)


def test_a_bad_or_out_of_range_override_keeps_the_default(agent_ns, monkeypatch):
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    for raw in ("not json", json.dumps({"ai_call_context_fill_max": 5, "app_table_labels": "no"}), json.dumps([1])):
        monkeypatch.setitem(agent_ns, "inspire_widget", _reader(raw))
        assert agent_ns["runtime_setting"]("ai_call_context_fill_max") == runtime["ai_call_context_fill_max"]
        assert agent_ns["runtime_setting"]("app_table_labels") is runtime["app_table_labels"]


def test_only_the_two_keys_can_be_overridden(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "inspire_widget", _reader(json.dumps({"step_ledger": False})))
    assert agent_ns["runtime_setting"]("step_ledger") is agent_ns["TECHNICAL_CONTEXT"]["runtime"]["step_ledger"]


def test_the_launcher_forwards_the_runtime_override_to_the_child_run(agent_ns):
    import os, sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from _agentload import agent_source
    main_src = agent_source()[agent_source().index("def main():"):]
    assert "_job_widgets[RUNTIME_OVERRIDE_PARAM] = dbutils.widgets.get(RUNTIME_OVERRIDE_PARAM)" in main_src
    assert agent_ns["RUNTIME_OVERRIDE_PARAM"] not in agent_ns["_NOTEBOOK_WIDGET_NAMES"]
