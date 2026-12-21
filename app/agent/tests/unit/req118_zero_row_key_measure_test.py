"""REQ-118 (high): a use case whose key measure matches 0 rows must not reach the readiness gate as "measured 0".
The measure step swaps the filter value for the nearest one that has rows, or marks the KPI unmeasurable with a reason."""
import json
import os

from rc14_key_measure_test import TABLE, _Deep, _spec
from v120_genie_support import build_inspire

NOTEBOOK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "dbx_inspire_ai_agent.ipynb")


def test_req118_zero_row_value_is_swapped_and_measures_above_zero(agent_ns):
    inst = build_inspire(agent_ns)
    deep = _Deep(agent_ns, [("first time buyers", 7), ("returning", 20)], {"first time buyers": 7.0})
    spec = _spec("first-time buyers")
    assert inst._key_measure_swap(spec, deep) == 7.0
    assert spec["filter_value"] == "first time buyers" and spec["computable"] is True


def test_req118_no_close_value_is_unmeasurable_not_zero(agent_ns):
    inst = build_inspire(agent_ns)
    deep = _Deep(agent_ns, [("returning", 20)], {})
    spec = _spec("first-time buyers")
    assert inst._key_measure_swap(spec, deep) is None
    assert spec["computable"] is False and spec["unmeasurable_reason"], "the reader sees why, no silent 0"


def test_req118_the_measure_loop_calls_the_swap_on_a_no_rows_error():
    with open(NOTEBOOK, encoding="utf-8") as handle:
        source = "".join(json.load(handle)["cells"][1]["source"])
    call = source.index("value = self._key_measure_swap(spec, deep)")
    assert "DeepEvidenceNoRows" in source[call - 600:call], "the swap runs where measure_kpi raises on zero rows"
