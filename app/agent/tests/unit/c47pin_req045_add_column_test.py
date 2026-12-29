"""REQ-045 pin: an add-column vibe adds the column to the table and the version is not held by the untargeted guard."""
import copy

from add_column_vibe_test import ASK, ASSET, RECORDS, _page, _widened
import shell_sql


def test_req045_add_column_vibe_keeps_the_new_column_and_blocks_nothing(agent_ns):
    prior, new = _page(), _widened()
    assert agent_ns["implement_query_widened"](prior["datasets"][0]["sql"], new["datasets"][0]["sql"]) is True
    targets = agent_ns["implement_untargeted_targets"]("app", [(ASSET, ASK)], prior, new, RECORDS, shell_sql)
    changes = agent_ns["implement_untargeted_changes"]("app", prior, new, targets, RECORDS)
    assert changes == [], "a widened select must not count as a change to the filters and KPIs that read it"
    merged, _restored, blocked = agent_ns["implement_restore_untargeted"]("app", prior, copy.deepcopy(new), changes, targets, RECORDS)
    assert blocked == []
    assert [c["column"] for c in merged["records"]["columns"]] == ["entity_label", "loyalty_tier"]


def test_req045_the_loyalty_tier_vibe_is_met_by_the_merged_page_and_not_by_the_page_without_the_column(agent_ns):
    from rc6d_vibe_check_test import _check
    prior, new = _page(), _widened()
    targets = agent_ns["implement_untargeted_targets"]("app", [(ASSET, ASK)], prior, new, RECORDS, shell_sql)
    changes = agent_ns["implement_untargeted_changes"]("app", prior, new, targets, RECORDS)
    merged, _restored, blocked = agent_ns["implement_restore_untargeted"]("app", prior, copy.deepcopy(new), changes, targets, RECORDS)
    assert blocked == []
    assert _check(agent_ns, ASK["ask"], ASK["check"], merged)["status"] == "done"
    assert _check(agent_ns, ASK["ask"], ASK["check"], prior)["status"] == "missing"
