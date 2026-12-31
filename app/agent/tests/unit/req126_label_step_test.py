"""REQ-126: the Data Filter Label step reaches the App's step list with its FIRED count (12 of 12 names carry the label)."""
import json
import os

import pytest

LINE = '[DATA-FILTER-LABEL FIRED] 12 of 12 names carried the label "Tokyo Tidbits"; re-asked 0, deterministic rewrite 0, kept 0 user-named'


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


def test_req126_the_label_step_row_carries_the_fired_count_the_steps_route_returns(run):
    run._emit_pipeline_status(stage_name="Final Gate", step_name="Data Filter Label", sub_step_name="Complete",
                              status="ended_success", message=LINE, keep_detail=True)
    row = run.atomic_writer.calls[-1]
    assert "12 of 12 names carried the label" in row["message"]
    assert row["step_name"] == "go/inspire is working on data filter label"


def test_req126_the_run_emits_the_label_step_in_the_notebook_and_the_bundled_copy():
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(os.path.dirname(here)))
    for notebook in (os.path.join(root, "dbx_inspire_ai_agent.ipynb"), os.path.join(root, "agent", "agent", "dbx_inspire_ai_agent.ipynb")):
        with open(notebook, encoding="utf-8") as handle:
            source = "".join("".join(c["source"]) for c in json.load(handle)["cells"])
        assert 'step_name="Data Filter Label"' in source and "keep_detail=True" in source, notebook
