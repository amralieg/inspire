import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ledger_walk_check import unwalked_rows


def test_flags_done_row_without_walk():
    text = "| REQ-1 | a | DONE | code on dev |\n| REQ-2 | a | DONE | walked live PASS 1440x900 |\n| REQ-3 | a | OPEN | none |\n"
    assert unwalked_rows(text) == ["REQ-1"]


def test_keeps_walked_and_open_rows():
    assert unwalked_rows("| REQ-2 | DONE | walk run PASS |\n| REQ-3 | OPEN | x |\n") == []
