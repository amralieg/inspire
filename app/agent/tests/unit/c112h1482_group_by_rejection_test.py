"""REQ-1482: a generated use-case notebook must never reject the Grouping the person chose
('group_by is customer_name; this use case requires all'). Every shape of rejection is refused before any run;
a cell that only reads group_by is kept."""
import pytest

TOP_LEVEL_IF = '''
if group_by != "all":
    raise ValueError(f"group_by is {group_by!r}; this use case requires all")
'''
TOP_LEVEL_ASSERT = '''
assert group_by == "all", "this use case requires all"
'''
IN_FUNCTION_NOT_IN = '''
def check():
    if group_by not in ("all",):
        raise ValueError("grouping")
'''
EXIT_SHAPE = '''
if group_by != "all":
    dbutils.notebook.exit("group_by is " + group_by)
'''
KEEP_TOP_LEVEL = '''
label = "all customers" if group_by == "all" else group_by
frame = load(group_by)
'''


@pytest.mark.parametrize("source", [TOP_LEVEL_IF, TOP_LEVEL_ASSERT, IN_FUNCTION_NOT_IN, EXIT_SHAPE],
                         ids=["top_if_raise", "top_assert", "fn_not_in", "notebook_exit"])
def test_every_shape_that_rejects_the_chosen_grouping_is_refused(agent_ns, source):
    [problem] = agent_ns["implement_group_by_rejection_problems"]([("cell 4", source)])
    assert problem.startswith("group_by check:") and "explicit Grouping wins" in problem


def test_a_cell_that_only_reads_the_grouping_is_kept(agent_ns):
    assert agent_ns["implement_group_by_rejection_problems"]([("cell 4", KEEP_TOP_LEVEL)]) == []
