"""REQ-1481 (g1481): a notebook whose rows carry ai_facts without a valid AI_CATEGORIES stops with InspireOutcomeMissing from
inspire_ai_config; the check runs before any run and the build loop sends the notebook back to Genie instead of previewing it."""
import pytest

from v140_implement_test import _cell, _notebook_inspire, _NotebookWorkspace, sdk_stub  # noqa: F401

FACTS = "def run_use_case():\n    frame = {'entity_id': ['a'], 'ai_facts': ['x']}\n    return {'status': 'written'}\n"
GOOD = "AI_CATEGORIES = {'ai_cat_driver': {'meaning': 'what moved it', 'values': ['Price', 'Volume']}}\n"


def _check(ns, source):
    return ns["implement_ai_categories_problems"]([("cell 3", source)])


def test_a_notebook_writing_ai_facts_without_categories_is_refused_before_any_run(agent_ns):
    [missing] = _check(agent_ns, FACTS)
    assert missing.startswith("AI categories: no cell defines AI_CATEGORIES at its top level") and "InspireOutcomeMissing" in missing
    assert "ai_cat_driver" in missing, "the problem carries the shape Genie must write"
    assert _check(agent_ns, GOOD + FACTS) == [] and _check(agent_ns, FACTS + "\n" + GOOD) == []
    assert _check(agent_ns, "def run_use_case():\n    return 3\n") == [], "no ai_facts column, no categories needed"


@pytest.mark.parametrize("bad", ["{}", "{'ai_cat_x': {'meaning': 'm', 'values': ['Only']}}",
                                 "{'driver': {'meaning': 'm', 'values': ['A', 'B']}}",
                                 "{'ai_cat_x': {'meaning': 'm', 'values': ['Low', 'High']}}"])
def test_categories_the_run_would_reject_are_refused_before_any_run(agent_ns, bad):
    [problem] = _check(agent_ns, f"AI_CATEGORIES = {bad}\n" + FACTS)
    assert problem.startswith("AI categories: AI_CATEGORIES in cell 3 line 1 fails the run's check"), problem
    assert _check(agent_ns, "AI_CATEGORIES = build()\n" + FACTS) == [], "a computed dict is left to the run's own check"


def test_the_build_loop_treats_missing_categories_as_unrunnable(agent_ns, sdk_stub):
    inst = _notebook_inspire(agent_ns, _NotebookWorkspace({"cells": [_cell(None, FACTS)]}, modified_at=5))
    found = [p for p in inst._implement_cell_problems("/W/nb") if p.startswith("AI categories")]
    assert found and all(p.startswith(agent_ns["IMPLEMENT_UNRUNNABLE_CHECKS"]) for p in found)
