import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def test_REQ1347_a_done_row_whose_acceptance_still_says_in_progress_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9401 | 2026-12-15 | relays: a DONE, b BLOCKED | DONE | C90 | note | In Progress | scope |")
    assert lc.done_but_in_progress(rows) == [("REQ-9401", "done_but_in_progress")]


def test_REQ1347_a_done_row_with_done_acceptance_and_an_open_row_pass():
    rows = lc.parse_ledger(HEAD + "| REQ-9402 | 2026-12-15 | relays | DONE | C90 | note | Done | scope |\n"
                           "| REQ-9403 | 2026-12-15 | relays | OPEN | C90 | note | In Progress | scope |")
    assert lc.done_but_in_progress(rows) == []
    assert lc.done_but_in_progress in lc.CHECKS
