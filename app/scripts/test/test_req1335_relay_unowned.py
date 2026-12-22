import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def test_REQ1335_an_open_relay_row_with_no_owning_lane_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9101 | 2026-12-15 | Governor relay: fill to 14 | OPEN |  | note | In Progress | scope |")
    assert lc.relay_unowned(rows) == [("REQ-9101", "relay_unowned")]


def test_REQ1335_an_owned_relay_row_and_an_unowned_non_relay_row_pass():
    rows = lc.parse_ledger(HEAD + "| REQ-9102 | 2026-12-15 | relay to C87 | OPEN | C87 | note | In Progress | scope |\n"
                           "| REQ-9103 | 2026-12-15 | change a label | OPEN |  | note | In Progress | scope |")
    assert lc.relay_unowned(rows) == []
    assert lc.CHECKS and lc.relay_unowned in lc.CHECKS
