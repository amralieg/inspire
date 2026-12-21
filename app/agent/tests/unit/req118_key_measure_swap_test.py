"""REQ-118: a use case whose key measure matches 0 rows must not stop the build ("open first-time buyers measured 0"): the nearest
value with rows replaces it; with none close the KPI is unmeasurable with a reason and is never measured as zero."""
from rc14_key_measure_test import TABLE, _Deep, _spec
from v120_genie_support import build_inspire


def test_req118_a_zero_row_key_measure_is_swapped_so_readiness_does_not_see_zero(agent_ns):
    inst = build_inspire(agent_ns)
    deep = _Deep(agent_ns, [("new customers", 12), ("first time buyers", 7)], {"first time buyers": 7.0})
    spec = _spec()
    assert inst._key_measure_swap(spec, deep) == 7.0
    assert spec["filter_value"] == "first time buyers" and spec["computable"] is True


def test_req118_no_close_value_marks_the_kpi_unmeasurable_not_zero(agent_ns):
    inst = build_inspire(agent_ns)
    deep = _Deep(agent_ns, [("gift cards", 0)], {})
    spec = _spec()
    assert inst._key_measure_swap(spec, deep) is None
    assert spec["computable"] is False and spec["unmeasurable_reason"]
