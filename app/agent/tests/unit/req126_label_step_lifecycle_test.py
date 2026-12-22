import logging

import pytest

STATS = {"affected": 12, "carried": 12, "reasked": 0, "fallback": 0, "kept_user_named": 0}
NAME_STATS = {"long": 0, "reasked": 0, "shortened": 0, "kept_user_named": 0}


class _Writer:
    def __init__(self):
        self.calls = []

    def emit_step(self, **kwargs):
        self.calls.append(kwargs)
        return len(self.calls)


class _Agent:
    def run_worker(self, *args, **kwargs):
        raise AssertionError("no worker call expected")


@pytest.fixture
def run(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["DATA_FILTER_LABEL"], "text", "Tokyo Tidbits")
    instance = object.__new__(agent_ns["DatabricksInspire"])
    instance.atomic_writer = _Writer()
    instance.logger = logging.getLogger("req126")
    instance.ai_agent = _Agent()
    instance._get_generation_instruction_for_prompt = lambda name: ""
    instance._genie_involved_tables = lambda uc: []
    return instance


def _label_rows(run):
    return [c for c in run.atomic_writer.calls if c["step_name"] == "go/inspire is working on data filter label"]


def test_req126_the_label_step_opens_before_the_label_gate_runs_and_closes_with_the_fired_counts(run, agent_ns, monkeypatch):
    seen = {}

    def labels(*args, **kwargs):
        seen["rows_when_gate_ran"] = len(_label_rows(run))
        return dict(STATS)

    monkeypatch.setitem(agent_ns, "ensure_data_filter_labels", labels)
    monkeypatch.setitem(agent_ns, "ensure_name_lengths", lambda *a, **k: dict(NAME_STATS))
    run._apply_name_gates([{"usecase": "x"}], strategy_rule="")
    rows = _label_rows(run)
    assert seen["rows_when_gate_ran"] == 1
    assert rows[0]["status"] == "started"
    assert rows[-1]["status"] == "ended_success" and rows[-1]["step_id"] == 1
    assert "12 of 12 names carried the label" in rows[-1]["message"]
    assert "FIRED" not in rows[-1]["message"]


def test_req126_a_failing_name_length_gate_still_closes_the_label_step_with_its_counts(run, agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "ensure_data_filter_labels", lambda *a, **k: dict(STATS))

    def boom(*args, **kwargs):
        raise RuntimeError("length gate failed")

    monkeypatch.setitem(agent_ns, "ensure_name_lengths", boom)
    with pytest.raises(RuntimeError):
        run._apply_name_gates([{"usecase": "x"}], strategy_rule="")
    rows = _label_rows(run)
    assert rows[-1]["status"].startswith("ended_")
    assert "12 of 12 names carried the label" in rows[-1]["message"]


def test_req126_a_failing_label_gate_closes_the_step_as_an_error(run, agent_ns, monkeypatch):
    def boom(*args, **kwargs):
        raise RuntimeError("label gate failed")

    monkeypatch.setitem(agent_ns, "ensure_data_filter_labels", boom)
    with pytest.raises(RuntimeError):
        run._apply_name_gates([{"usecase": "x"}], strategy_rule="")
    rows = _label_rows(run)
    assert [r["status"] for r in rows] == ["started", "ended_error"]


def test_req126_no_label_means_no_label_step(run, agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns["DATA_FILTER_LABEL"], "text", "")
    monkeypatch.setitem(agent_ns, "ensure_data_filter_labels", lambda *a, **k: dict(STATS))
    monkeypatch.setitem(agent_ns, "ensure_name_lengths", lambda *a, **k: dict(NAME_STATS))
    run._apply_name_gates([{"usecase": "x"}], strategy_rule="")
    assert _label_rows(run) == []
