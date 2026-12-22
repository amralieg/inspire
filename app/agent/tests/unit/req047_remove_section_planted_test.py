"""REQ-047 (PRESENT): "Remove the X page/section" removes it from the nav and the page. The must-fail case runs the same check on a
private namespace whose `implement_app_removals` is planted broken (in memory only); the must-keep case runs it on the real code."""
import pytest

from app_section_removal_test import FORECAST, _resolve


def _removal_outcome(ns):
    assert _resolve(ns, "Remove the Accuracy page") == (["performance"], ["Accuracy"], [], [])
    assert _resolve(ns, "Remove the small multiples", FORECAST) == ([], [], ["small_multiples"], [])
    page = {"charts": [{"id": "a", "section": "small_multiples"}]}
    assert ns["implement_removed_section_uses"](page, ["small_multiples"]) == ["small_multiples"]


def test_req047_must_fail_when_the_removal_ask_is_ignored(fresh_ns):
    fresh_ns["implement_app_removals"] = lambda text, layout: ([], [], [], [])
    with pytest.raises(AssertionError):
        _removal_outcome(fresh_ns)


def test_req047_must_fail_when_a_removed_section_is_still_on_the_page(fresh_ns):
    fresh_ns["implement_removed_section_uses"] = lambda page, sections: []
    with pytest.raises(AssertionError):
        _removal_outcome(fresh_ns)


def test_req047_must_keep_the_removal_on_the_real_code(agent_ns):
    _removal_outcome(agent_ns)
