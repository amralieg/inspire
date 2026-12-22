"""REQ-045 (PRESENT): an add-column vibe keeps the new column and blocks nothing. The must-fail case runs the same check on a private
namespace whose `implement_query_widened` is planted broken (in memory only); the must-keep case runs it on the real code."""
import copy

import pytest

from add_column_vibe_test import ASK, ASSET, RECORDS, _page, _widened
import shell_sql


def _add_column_outcome(ns):
    prior, new = _page(), _widened()
    targets = ns["implement_untargeted_targets"]("app", [(ASSET, ASK)], prior, new, RECORDS, shell_sql)
    changes = ns["implement_untargeted_changes"]("app", prior, new, targets, RECORDS)
    assert changes == [], "a widened select must not count as a change to the filters and KPIs that read it"
    merged, _restored, blocked = ns["implement_restore_untargeted"]("app", prior, copy.deepcopy(new), changes, targets, RECORDS)
    assert blocked == []
    assert [c["column"] for c in merged["records"]["columns"]] == ["entity_label", "loyalty_tier"]


def test_req045_must_fail_when_the_widened_select_is_treated_as_a_change(fresh_ns):
    fresh_ns["implement_query_widened"] = lambda old, new: False
    with pytest.raises(AssertionError):
        _add_column_outcome(fresh_ns)


def test_req045_must_keep_the_column_on_the_real_code(agent_ns):
    _add_column_outcome(agent_ns)
