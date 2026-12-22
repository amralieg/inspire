"""REQ-346 (PRESENT proof, c139h04): a method-only repair whose text names a keyword is not refused; a real grouping change still is.
The must-fail is a planted stub guard that reads the change text (the original bug); the must-keep runs the real guard."""
from rc2_choice_guard_test import CORE_GROUPED, RECORDED_METHOD_ONLY, fill


def stub_guard_reads_text(changes_list, pinned):
    """Planted bug: refuses any change whose free text names grouping, scope or measure."""
    out = []
    for f in changes_list:
        for c in f.get("changes", []):
            if any(k in (c.get("what", "") + c.get("method_now", "")).lower() for k in ("group", "scope", "measure")):
                out.append("grouping changed")
    return out


def invariant(guard, pinned):
    method_only = guard([fill([RECORDED_METHOD_ONLY], [("group_by", "transaction_type")])], pinned)
    assert method_only == [], f"a method-only repair was refused: {method_only}"
    real_change = guard([fill(widgets=[("group_by", "all")])], pinned)
    assert real_change, "a real grouping change must still be refused"


def test_planted_text_reading_guard_is_caught():
    try:
        invariant(stub_guard_reads_text, {"group_by": "transaction_type"})
    except AssertionError as e:
        assert "method-only repair was refused" in str(e)
    else:
        raise AssertionError("the planted stub passed the invariant; the test cannot catch the bug")


def test_real_guard_keeps_method_only_passing_and_grouping_refused(agent_ns):
    pinned = agent_ns["implement_choice_pinned"](CORE_GROUPED, None)
    invariant(agent_ns["implement_choice_changes"], pinned)
