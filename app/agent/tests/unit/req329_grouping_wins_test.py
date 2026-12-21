"""REQ-329 (ALREADY-ON-DEV 84bc0c25b): the Grouping the person asked for is the one the run uses; the group_by variable holds only the widget value."""
from v329_grouping_wins_test import GROUPING, GOOD, test_the_group_by_variable_holds_only_the_widget_value  # noqa: F401


def test_req329_a_notebook_that_groups_by_all_instead_of_the_asked_column_is_refused(agent_ns):
    bad = GOOD.replace('group_by = dbutils.widgets.get("group_by")', 'group_by = "all"')
    problems = agent_ns["implement_grouping_problems"]([("cell 3", bad)], GROUPING)
    assert any("other than the widget's value" in p for p in problems), problems


def test_req329_a_notebook_that_reads_the_widget_passes(agent_ns):
    assert agent_ns["implement_grouping_problems"]([("cell 3", GOOD)], GROUPING) == []
