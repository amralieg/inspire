import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc
import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def test_REQ0912_an_approved_merge_with_no_decision_row_naming_its_sha_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9601 | 2026-12-14 | merge fixig | OPEN | C71 | note | Done | scope |\n"
                           "| D-C71-1 | 2026-12-14 | allowed | OPEN | C71 | note | none | scope |")
    assert cc.approval_unrecorded(rows, "D-C71-1", "598595de7") == [("D-C71-1", "approval_not_recorded")]
    assert cc.approval_unrecorded([], "D-C71-1", "598595de7") == [("D-C71-1", "approval_not_recorded")]


def test_REQ0912_a_decision_row_recording_the_approval_and_the_sha_passes():
    rows = lc.parse_ledger(HEAD + "| D-C71-1 | 2026-12-14 | Amr approved the merge | DONE | C71 | merged 598595de7 | Done | scope |")
    assert cc.approval_unrecorded(rows, "D-C71-1", "598595de7") == []
