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


class WalkViewports(unittest.TestCase):
    def test_a_done_live_walk_must_name_both_viewports(self):
        from ledger_done_check import walk_viewport_violations
        rows = parse_rows("""| REQ-5 | x | live walk PASS 1440x900 | DONE |
| REQ-6 | x | live walk PASS 1440x900 and 1280x800 | DONE |
| REQ-7 | x | no walk claimed | DONE |
""")
        self.assertEqual(walk_viewport_violations(rows), ["REQ-5: live walk without both viewports 1440x900 and 1280x800"])


class BareDone(unittest.TestCase):
    def test_a_done_row_whose_evidence_is_only_the_word_done_is_flagged(self):
        from ledger_done_check import bare_done_violations
        rows = parse_rows("""| REQ-8 | relay | DONE | Done | note |
| REQ-9 | relay fixed on dev 7641c6359 | DONE | Done | note |
""")
        self.assertEqual(bare_done_violations(rows), ["REQ-8: DONE with no SHA, test or walk"])
