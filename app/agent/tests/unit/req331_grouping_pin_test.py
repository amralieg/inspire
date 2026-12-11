"""REQ-331: a repair never swaps the person's chosen Grouping for Global grouping; when it cannot keep it the build stops with a plain reason.

Live shape (W2-C log): the chosen Grouping was `transaction_type`, a repair wrote the Grouping default `all` (Global grouping) and the build
reported one group. Pin: the swap is put back to the plan, and a swap that is left in place is refused naming the grouping.
"""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

GROUPING = {"columns": ["transaction_type"], "one_model": False}
CORE = [{"name": "group_by", "default": "transaction_type"}]


def fill(default):
    return {"status": "built", "changes": [], "widgets": [{"name": "group_by", "default": default}]}


def test_a_repair_that_swaps_the_chosen_grouping_for_global_is_put_back_to_the_plan(agent_ns):
    fixes = agent_ns["implement_widget_default_fixes"](fill("all"), CORE)
    assert [(w["name"], held, planned) for w, held, planned in fixes] == [("group_by", "all", "transaction_type")], fixes


def test_a_swap_that_stays_in_place_stops_the_build_with_a_plain_reason(agent_ns):
    pinned = agent_ns["implement_choice_pinned"](CORE, None)
    moved = agent_ns["implement_choice_changes"]([fill("all")], pinned)
    assert len(moved) == 1 and "transaction_type" in moved[0], moved
    text = agent_ns["implement_choice_refusal"](GROUPING, moved)
    assert text.startswith("could not group by transaction_type: a repair tried to change it"), text
    assert agent_ns["implement_choice_changes"]([fill("transaction_type")], pinned) == [], "the kept grouping is not refused (must-pass)"
