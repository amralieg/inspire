import pytest

CHECK = "def run_use_case():\n    group_by = dbutils.widgets.get('group_by')\n    if group_by != 'all':\n        %s\n    return 1\n"


@pytest.mark.parametrize("stop", ["dbutils.notebook.exit('wrong grouping')", "sys.exit(1)", "exit(1)", "quit()"])
def test_a_cell_that_exits_on_the_chosen_grouping_is_refused(agent_ns, stop):
    [problem] = agent_ns["implement_group_by_rejection_problems"]([("cell 4", CHECK % stop)])
    assert problem.startswith("group_by check:") and "explicit Grouping wins" in problem


def test_a_cell_that_branches_on_the_grouping_without_stopping_is_kept(agent_ns):
    assert agent_ns["implement_group_by_rejection_problems"]([("cell 4", CHECK % "label = 'x'")]) == []
