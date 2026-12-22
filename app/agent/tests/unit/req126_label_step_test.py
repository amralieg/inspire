"""REQ-126: the Data Filter Label step reaches the App's step list with its FIRED count (12 of 12 names carry the label)."""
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


def test_req126_the_run_emits_the_label_step_with_its_counts(run):
    stats = {"carried": 12, "affected": 12, "reasked": 0, "fallback": 0, "kept_user_named": 0}
    run._emit_data_filter_label_step(stats, "Region A")
    started, done = run.atomic_writer.calls[-2:]
    assert started["status"] == "started" and done["status"] == "ended_success"
    assert "12 of 12 names carried the label" in done["message"] and "FIRED" not in done["message"]
    run._emit_data_filter_label_step({**stats, "carried": 10, "fallback": 2}, "Region A")
    assert run.atomic_writer.calls[-1]["status"] == "ended_warning"


def test_req126_no_label_emits_no_step(run):
    run._emit_data_filter_label_step({}, "")
    assert run.atomic_writer.calls == []
