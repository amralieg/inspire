import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ledger_done_check import parse_rows, duplicate_violations

LEDGER = """| REQ-1 | x | duplicate of REQ-2 | DONE |
| REQ-2 | x | work | OPEN |
| REQ-3 | x | duplicate of REQ-4 | DONE |
| REQ-4 | x | work | DONE |
"""


class DuplicateCheck(unittest.TestCase):
    def test_done_duplicate_of_an_open_row_is_flagged_and_a_done_target_passes(self):
        got = duplicate_violations(parse_rows(LEDGER))
        self.assertEqual(got, ["REQ-1: DONE as duplicate of REQ-2 which is not DONE"])
