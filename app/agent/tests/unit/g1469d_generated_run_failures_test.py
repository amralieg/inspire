import pytest


GROUP_REJECT = '''
def _validate_parameters():
    if group_by != "all":
        raise ValueError(f"group_by is {group_by!r}; this use case requires all")
'''
GROUP_REJECT_ROWS = '''
def _validate_parameters():
    checks = [(group_by == "all", "group_by", group_by, "all")]
    for passed, name, value, allowed in checks:
        if not passed:
            raise ValueError(name)
'''
GROUP_FINE = '''
def _validate_parameters():
    if min_rows < 1:
        raise ValueError("min_rows")

def load(group_by):
    if group_by == "all":
        return 1
    return 2
'''


@pytest.mark.parametrize("source", [GROUP_REJECT, GROUP_REJECT_ROWS], ids=["if_raise", "checks_tuple"])
def test_a_cell_that_rejects_the_chosen_grouping_is_refused(agent_ns, source):
    [problem] = agent_ns["implement_group_by_rejection_problems"]([("cell 4", source)])
    assert problem.startswith("group_by check:") and "explicit Grouping wins" in problem


def test_a_cell_that_only_reads_the_grouping_is_kept(agent_ns):
    assert agent_ns["implement_group_by_rejection_problems"]([("cell 4", GROUP_FINE)]) == []
