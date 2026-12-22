"""REQ-329 (PRESENT): a Grouping the person chose (a column) is the Grouping the run uses; generated code that rebinds group_by to "all"
or to a fixed list is refused.

must-keep: the real implement_grouping_problems accepts code that reads group_by from the widget and refuses code that rebinds it.
must-fail: a stub namespace whose implement_grouping_problems waves everything through (the REQ-329 defect: a forecast asked for
transaction_type ran as one group) lets the rebinding code pass, so the check below fails on it."""
from v329_grouping_wins_test import GOOD, GROUPING

REBOUND = GOOD.replace('group_by = dbutils.widgets.get("group_by")', 'group_by = dbutils.widgets.get("group_by") or "all"')


def _refused(ns, code):
    problems = ns["implement_grouping_problems"]([("cell 3", code)], GROUPING)
    return any("other than the widget's value" in p for p in problems)


def test_req329_must_keep_the_real_check_passes_the_widget_read_and_refuses_the_rebinding(agent_ns):
    assert _refused(agent_ns, GOOD) is False
    assert _refused(agent_ns, REBOUND) is True


def test_req329_must_fail_a_stub_that_accepts_everything_lets_the_rebinding_through(agent_ns):
    stub = dict(agent_ns, implement_grouping_problems=lambda cells, grouping: [])
    assert _refused(stub, REBOUND) is False, "the planted stub is the REQ-329 defect"
    assert _refused(stub, REBOUND) != _refused(agent_ns, REBOUND), "the check can tell the stub from the real code"
