import pytest

ASKED = "transaction_type"


def problems(agent_ns, record, asked=ASKED):
    return agent_ns["implement_grouping_proof_problems"](record, asked, "run-1")


def test_a_run_that_collapsed_the_asked_grouping_into_one_global_group_is_refused(agent_ns):
    found = problems(agent_ns, {"group_by": "all", "mode": "all", "groups": 1})
    assert len(found) == 1
    assert "transaction_type" in found[0] and "all" in found[0] and "1 group" in found[0]


def test_a_run_with_no_recorded_grouping_is_refused(agent_ns):
    assert problems(agent_ns, None)


def test_a_run_grouped_by_the_asked_column_into_twelve_groups_passes(agent_ns):
    assert problems(agent_ns, {"group_by": ["transaction_type"], "mode": "columns", "groups": 12}) == []


@pytest.mark.parametrize("record", [
    {"group_by": ["region"], "mode": "columns", "groups": 12},
    {"group_by": ["transaction_type", "region"], "mode": "columns", "groups": 12},
    {"group_by": ["transaction_type"], "mode": "columns", "groups": 0},
])
def test_a_run_grouped_by_another_column_is_refused(agent_ns, record):
    assert problems(agent_ns, record)


def test_a_person_who_asked_for_all_gets_one_global_group_without_a_complaint(agent_ns):
    assert problems(agent_ns, {"group_by": "all", "mode": "all", "groups": 1}, "all") == []
