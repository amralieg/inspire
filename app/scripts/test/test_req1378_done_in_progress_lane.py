import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def test_REQ1378_a_done_row_whose_lane_cell_says_in_progress_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9501 | 2026-12-15 | relays | DONE | In Progress | note | Done | scope |")
    assert lc.done_in_progress_lane(rows) == [("REQ-9501", "done_in_progress_lane")]


def test_REQ1378_a_done_row_with_a_lane_name_and_an_open_row_pass():
    rows = lc.parse_ledger(HEAD + "| REQ-9502 | 2026-12-15 | relays | DONE | C90 | note | Done | scope |\n"
                           "| REQ-9503 | 2026-12-15 | relays | OPEN | In Progress | note | Done | scope |")
    assert lc.done_in_progress_lane(rows) == []
    assert lc.done_in_progress_lane in lc.CHECKS
