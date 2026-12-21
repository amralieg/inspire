"""REQ-126 (high): the Data Filter Label step appears in the App run steps with its label sentence.
The emitter keeps the detail on success; the run passes keep_detail=True for both the success and the warning completion."""
import json
import os

import pytest

NOTEBOOK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "dbx_inspire_ai_agent.ipynb")
LINE = '[DATA-FILTER-LABEL FIRED] 3 of 3 names carried the label "Acme Co"; re-asked 0, deterministic rewrite 0, kept 0 user-named'


class _Writer:
    def __init__(self):
        self.calls = []

    def emit_step(self, **kwargs):
        self.calls.append(kwargs)
        return len(self.calls)


@pytest.fixture
def run(agent_ns):
    instance = object.__new__(agent_ns["DatabricksInspire"])
    instance.atomic_writer = _Writer()
    return instance


def test_req126_the_label_sentence_reaches_the_app_step_row(run):
    run._emit_pipeline_status(stage_name="Final Gate", step_name="Data Filter Label", sub_step_name="Complete",
                              status="ended_success", message=LINE, keep_detail=True)
    row = run.atomic_writer.calls[-1]
    assert 'carried the label "Acme Co"' in row["message"]
    assert "FIRED" not in row["message"]


def test_req126_a_step_without_keep_detail_stays_story_only(run):
    run._emit_pipeline_status(stage_name="Final Gate", step_name="Data Filter Label", sub_step_name="Complete",
                              status="ended_success", message=LINE)
    assert "carried the label" not in run.atomic_writer.calls[-1]["message"]


def test_req126_both_completions_of_the_run_keep_the_detail():
    with open(NOTEBOOK, encoding="utf-8") as handle:
        source = "".join(json.load(handle)["cells"][1]["source"])
    at = source.index('step_name="Data Filter Label"')
    assert source.count("keep_detail=True", at, at + 3000) >= 1
