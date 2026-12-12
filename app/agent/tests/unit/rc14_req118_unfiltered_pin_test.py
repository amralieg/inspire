"""REQ-118 pin: a key measure with NO value filter that reads zero rows is also left out of the final list, and its reason
names the measure, not a filter column ('None = None')."""
from unittest.mock import MagicMock

from v120_genie_support import build_inspire
from rc14_key_measure_test import _Deep


def _unfiltered():
    return {"name": "open first-time buyers", "table": "main.s.orders", "aggregation": "COUNT", "column": "order_id",
            "computable": True, "query": "open first-time buyers"}


def test_an_unfiltered_key_measure_with_no_rows_is_unmeasurable_with_a_reason_that_names_the_measure(agent_ns):
    inst = build_inspire(agent_ns)
    spec = _unfiltered()
    assert inst._key_measure_swap(spec, _Deep(agent_ns, [], {})) is None
    assert spec["computable"] is False
    assert "matches no rows" in spec["unmeasurable_reason"]
    assert "None" not in spec["unmeasurable_reason"] and "open first-time buyers" in spec["unmeasurable_reason"]


def test_a_use_case_whose_unfiltered_key_measure_has_no_rows_is_left_out(agent_ns):
    inst = build_inspire(agent_ns)
    gate = MagicMock()
    inst._ai_gate = lambda: gate
    inst._user_protected_use_cases = lambda use_cases: {}
    spec = _unfiltered()
    inst._key_measure_swap(spec, _Deep(agent_ns, [], {}))
    gone = {"No": "N03-U03", "Name": "Follow up with first-time buyers", "KPIs": [spec]}
    kept = {"No": "N01-U01", "Name": "Win back lapsed passengers", "KPIs": [{"name": "lapsed", "computable": True}]}
    assert inst._drop_unmeasurable_use_cases([gone, kept]) == [kept]
