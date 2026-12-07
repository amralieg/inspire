"""REQ-594j W51: the model's echo of a business priority maps to the run's stated priority however it is worded or shaped,
so Business Priority Alignment only falls back to the default when no stated priority applies."""
import pytest

from v130_strategy_alignment_test import answer, context, harness, uc


def _priorities(agent_ns, stated):
    obj = harness(agent_ns)
    record = obj._validate_alignment_record(answer("U1", priority_alignment=stated), uc("U1"), context(agent_ns, obj))
    return record["priorities"]


@pytest.mark.parametrize("stated", [
    "Grow revenue",
    "Grow revenue, Protect margin",
    "- Grow revenue\n- Protect margin",
    ["Grow Revenue.", " protect  margin "],
    ["“Grow revenue”", "Protect-margin"],
])
def test_worded_or_shaped_echo_maps_to_stated_priorities(agent_ns, stated):
    got = _priorities(agent_ns, stated)
    assert got and set(got) <= {"Grow revenue", "Protect margin"}
    assert got[0] == "Grow revenue"


def test_unstated_priority_is_still_dropped(agent_ns):
    assert _priorities(agent_ns, ["Lift loyalty", "grow revenue"]) == ["Grow revenue"]
    assert _priorities(agent_ns, "Lift loyalty") == []


def test_matched_priority_is_written_and_boosts_alignment(agent_ns):
    obj = harness(agent_ns)
    ctx = context(agent_ns, obj)
    record = obj._validate_alignment_record(answer("U1", priority_alignment="Grow revenue"), uc("U1"), ctx)
    case = uc("U1")
    obj._apply_alignment_record(case, record, ctx)
    assert case["Business Priority Alignment"] == "Grow revenue"
    assert case["Strategic Alignment"] == 4.85
