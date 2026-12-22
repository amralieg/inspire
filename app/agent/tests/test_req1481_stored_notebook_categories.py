import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "unit"))
from test_req1470_preview_needs_value_formula import WITH_FORMULA, WRITTEN, _fill_and_preview, _inspire_with, sdk_stub  # noqa: E402,F401

FACTS = "def run_use_case(scope='preview'):\n    frame = {'entity_id': ['a'], 'value_at_stake': [3.0], 'ai_facts': ['x']}\n    return {'status': 'written'}\n"
GOOD = "AI_CATEGORIES = {'ai_cat_driver': {'meaning': 'what moved it', 'values': ['Price', 'Volume']}}\n"


def test_a_stored_notebook_with_ai_facts_and_no_categories_is_not_launched_again(agent_ns):
    inst = _inspire_with(agent_ns, "VALUE_AT_STAKE_FORMULA = '{margin:money} margin lost'\n" + FACTS, [])
    outcome = _fill_and_preview(inst, agent_ns, None, False)
    assert outcome["status"] == "failed" and outcome["launched"] is False and "AI_CATEGORIES" in outcome["error"]


def test_a_stored_notebook_with_categories_is_launched(agent_ns):
    inst = _inspire_with(agent_ns, "VALUE_AT_STAKE_FORMULA = '{margin:money} margin lost'\n" + GOOD + FACTS, [WRITTEN])
    assert _fill_and_preview(inst, agent_ns, None, False)["status"] == "written"
