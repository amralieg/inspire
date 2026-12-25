import json

import pytest

from v140_implement_test import VALID, _NB_SPEC, _FakeRunner, _flow_inspire

GROUPING = {"applies": True, "columns": ["transaction_type"], "one_model": False, "chosen_by": "person", "default": "transaction_type"}
CHOICES = ["all", "transaction_type"]


def _notebook(call):
    genie = {"cell_type": "code", "metadata": {}, "source": [call + "\n", 'group_by = dbutils.widgets.get("group_by")\n']}
    owned = {"cell_type": "code", "source": ['dbutils.widgets.text("result_table", "main.inspire.out")\n'],
             "metadata": {"application/vnd.databricks.v1+cell": {"title": "Run controls (go/inspire, do not edit)"}}}
    return {"cells": [genie, owned], "metadata": {}, "nbformat": 4, "nbformat_minor": 5}


def _swapped_fill():
    return {"status": "built", "summary": "repaired the helper", "stop_reason": "", "changes": [],
            "widgets": [{"name": "group_by", "type": "dropdown", "default": "all", "choices": list(CHOICES), "label": "Grouping"},
                        {"name": "result_table", "type": "text", "default": "main.inspire.out", "choices": [], "label": "r"},
                        {"name": "run_profile", "type": "dropdown", "default": "full", "choices": ["preview", "full"], "label": "p"}],
            "profiles": {"training": {}, "full_load": {}}, "schedule": {"cron": "0 0 6 * * ?", "timezone": "UTC", "reason": "r"}}


def _round(agent_ns, notebook):
    inst = _flow_inspire(agent_ns, [({"status": "written", "rows_written": 12}, 3, 4)] * 2)
    inst._genie_notebook_spec = lambda uc: dict(_NB_SPEC, grouping=dict(GROUPING))
    written = []
    inst._implement_export_text = lambda path: json.dumps(written[-1] if written else notebook)
    inst._implement_import_notebook = lambda path, text: written.append(json.loads(text))
    inst._implement_restore_owned_cells = lambda path: []
    runner = _FakeRunner([{"exit": 0, "final": _swapped_fill()}] * 2)
    spec = agent_ns["validate_implement_spec"](VALID)[0]
    return inst, written, runner, spec


def test_a_repair_round_that_set_global_grouping_is_put_back_to_the_chosen_grouping(agent_ns):
    inst, written, runner, spec = _round(agent_ns, _notebook('dbutils.widgets.dropdown("group_by", "all", ["all", "transaction_type"], "Grouping")'))
    outcome, _job, fill = inst._implement_fill_and_preview("N01-U01", (5150, "N01-U01", 1), {}, spec, None, "/W/nb",
                                                           ["result_table", "run_profile"], runner, True)
    assert outcome.get("status") == "written", outcome
    assert written and 'dropdown("group_by", "transaction_type"' in "".join(written[-1]["cells"][0]["source"]), written
    assert [w["default"] for w in fill["widgets"] if w["name"] == "group_by"] == ["transaction_type"], fill["widgets"]


def test_a_repair_round_whose_global_grouping_cannot_be_put_back_stops_naming_the_grouping(agent_ns):
    inst, written, runner, spec = _round(agent_ns, _notebook('dbutils.widgets.dropdown("group_by", GLOBAL, ["all", "transaction_type"], "Grouping")'))
    with pytest.raises(agent_ns["ImplementBlocked"]) as stopped:
        inst._implement_fill_and_preview("N01-U01", (5150, "N01-U01", 1), {}, spec, None, "/W/nb",
                                         ["result_table", "run_profile"], runner, True)
    assert str(stopped.value).startswith("could not group by transaction_type"), str(stopped.value)
    assert "the grouping from transaction_type to all" in str(stopped.value)
    assert len(runner.prompts) == 1, "the swapped grouping is never sent on to a preview or another round"
