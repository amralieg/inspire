import pytest

# REQ-329: the Grouping the person asked for is the one the run uses; a notebook that rebinds the group_by variable is refused.
GROUPING = {"applies": True, "columns": ["region", "plan_tier"], "default": "plan_tier", "chosen_by": "person"}

GOOD = '''
def score(records):
    group_by = dbutils.widgets.get("group_by")
    records = inspire_group_records(records, group_by=group_by)
    window = Window.partitionBy("inspire_group")
    return records.withColumn("z", F.avg("amount").over(window))
'''


@pytest.mark.parametrize("line,refused", [
    ('group_by = dbutils.widgets.get("group_by")', False),
    ('group_by = str(dbutils.widgets.get("group_by")).strip()', False),
    ('group_by = inspire_widget("group_by", "all")', False),
    ('group_by = "all"', True),
    ('group_by = dbutils.widgets.get("group_by") or "all"', True),
    ('group_by = ", ".join(["customer_name", "region", "plan_tier"])', True),
    ('group_by = ["region", "plan_tier"]', True),
    ('group_by = dbutils.widgets.get("group_by")\n    group_by = "all"', True),
])
def test_the_group_by_variable_holds_only_the_widget_value(agent_ns, line, refused):
    code = GOOD.replace('group_by = dbutils.widgets.get("group_by")', line)
    problems = agent_ns["implement_grouping_problems"]([("cell 3", code)], GROUPING)
    assert bool([p for p in problems if "other than the widget's value" in p]) is refused, problems
    assert refused or problems == []
