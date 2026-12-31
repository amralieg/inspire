"""REQ-1558: deep_value has a stage mapping and writes a progress step at least every INSPIRE_PROGRESS_STEP_SECONDS (120 s)."""
import json
import types

from _c122b7_support import DEEP, Gauge, make_inspire, use_cases


def test_deep_value_has_a_stage_and_a_story(agent_ns):
    stage, title = agent_ns["PROMPT_STORY_TITLES"]["deep_value"]
    assert stage != "go/inspire Progress" and title
    assert "deep_value" in agent_ns["PROMPT_STORY_STARTED_MESSAGES"]


def test_progress_interval_is_at_most_two_minutes(agent_ns):
    assert 0 < agent_ns["INSPIRE_PROGRESS_STEP_SECONDS"] <= 120


def test_deep_value_writes_progress_steps_while_calls_run(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_PROGRESS_STEP_SECONDS", 0.05)
    gauge = Gauge(hold=0.15)

    def call(**kw):
        gauge.enter()
        try:
            return json.dumps(DEEP)
        finally:
            gauge.leave()
    steps = []
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=call))
    worker._emit_pipeline_status = lambda **kw: steps.append(kw) or 1
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, use_cases(8))
    mine = [s for s in steps if s["step_name"] == agent_ns["PROMPT_STORY_TITLES"]["deep_value"][1]]
    assert mine and mine[0]["status"] == "started" and mine[-1]["status"] == "ended_success"
    progress = [s for s in mine if s["sub_step_name"] == "Progress"]
    assert len(progress) >= 2, [s["sub_step_name"] for s in mine]
    assert all(s["stage_name"] == agent_ns["PROMPT_STORY_TITLES"]["deep_value"][0] for s in mine)
    assert "of 8" in progress[-1]["message"]


def test_no_progress_step_after_the_stage_ends(agent_ns, monkeypatch):
    import time
    monkeypatch.setitem(agent_ns, "INSPIRE_PROGRESS_STEP_SECONDS", 0.02)
    steps = []

    def emit(**kw):
        if kw["sub_step_name"] == "Progress":
            time.sleep(0.2)  # a slow progress write still running when the last call ends
        steps.append(kw)
        return 1
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=lambda **kw: (time.sleep(0.05), json.dumps(DEEP))[1]))
    worker._emit_pipeline_status = emit
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, use_cases(2))
    time.sleep(0.4)
    assert steps[-1]["status"] == "ended_success", [s["sub_step_name"] for s in steps]


def test_stored_rows_name_deep_value_in_step_and_progress(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_PROGRESS_STEP_SECONDS", 0.05)
    rows = []

    class Writer:
        def emit_step(self, **kw):
            rows.append(kw)
            return kw["step_id"] or len(rows)
    import time
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=lambda **kw: (time.sleep(0.15), json.dumps(DEEP))[1]), atomic_writer=Writer())
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, use_cases(4))
    assert all("valuing the shortlisted use cases" in f"{r['step_name']} {r['message']}".lower() for r in rows)
    progress = [r for r in rows if r["sub_step_name"].endswith("rogress")]
    assert len(progress) >= 2 and all("valuing the shortlisted use cases" in r["message"].lower() for r in progress)
    assert "valued" in progress[-1]["message"] and "of 4" in progress[-1]["message"]
