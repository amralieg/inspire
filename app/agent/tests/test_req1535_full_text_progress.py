import json
import time
import types

from _c122b7_support import make_inspire, use_cases


def test_full_text_writes_progress_steps_while_batches_run(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_PROGRESS_STEP_SECONDS", 0.05)
    runtime = agent_ns["TECHNICAL_CONTEXT"]["runtime"]
    monkeypatch.setitem(runtime, "full_text_batch_size", 2)

    def run_worker(**kw):
        time.sleep(0.15)
        nos = [row["No"] for row in json.loads(kw["prompt_vars"]["use_cases_json"])]
        return json.dumps([{"No": no, "Solution": "S", "Business Value": "V", "High Level Design": "D"} for no in nos])
    steps = []
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(run_worker=run_worker), _business_column_details_global=[], llm_timeout_seconds=300)
    worker._emit_pipeline_status = lambda **kw: steps.append(kw) or 1
    out = agent_ns["DatabricksInspire"]._write_full_text(worker, use_cases(12))
    assert out["written"] == 12
    mine = [s for s in steps if s["step_name"] == "Full Text For Selected Use Cases"]
    assert mine and mine[0]["status"] == "started" and mine[-1]["status"] == "ended_success"
    progress = [s for s in mine if s["sub_step_name"] == "Progress"]
    assert len(progress) >= 1 and "of 6" in progress[-1]["message"], [s["sub_step_name"] for s in mine]
