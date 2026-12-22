import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def ledger(*rows):
    return HEAD + "\n".join(rows)


def test_REQ1331_a_row_left_open_whose_acceptance_says_done_is_flagged():
    rows = lc.parse_ledger(ledger("| REQ-9001 | 2026-12-15 | relay | OPEN |  | note | Done (relayed) | scope |"))
    assert lc.open_but_done(rows) == [("REQ-9001", "open_but_done")]


def test_REQ1331_a_closed_row_and_an_in_progress_open_row_pass():
    rows = lc.parse_ledger(ledger(
        "| REQ-9002 | 2026-12-15 | relay | DONE |  | note | Done | scope |",
        "| REQ-9003 | 2026-12-15 | relay | OPEN |  | note | In Progress | scope |"))
    assert lc.open_but_done(rows) == []
