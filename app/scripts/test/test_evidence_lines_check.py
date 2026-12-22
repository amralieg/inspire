import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from evidence_lines_check import check


def line(*f):
    return "\t".join(f)


class EvidenceLines(unittest.TestCase):
    def test_a_row_with_no_line_is_flagged(self):
        self.assertEqual(check("", ["REQ-1"]), ["REQ-1: no evidence line"])

    def test_a_blocked_amr_line_without_an_amr_asks_item_is_flagged(self):
        text = line("REQ-1", "BLOCKED-AMR", "abc1234", "a/b.md:3", "Amr rules it out")
        self.assertEqual(check(text, ["REQ-1"]), ["REQ-1: BLOCKED-AMR needs an amr-asks item number"])

    def test_a_coded_line_without_a_sha_or_file_line_is_flagged(self):
        self.assertTrue(check(line("REQ-1", "CODED", "none", "a/b.py:3", "x"), ["REQ-1"]))
        self.assertTrue(check(line("REQ-1", "CODED", "abc1234", "a/b.py", "x"), ["REQ-1"]))

    def test_open_is_not_an_accepted_class(self):
        self.assertTrue(check(line("REQ-1", "OPEN", "abc1234", "a/b.py:3", "x"), ["REQ-1"]))

    def test_complete_lines_pass(self):
        text = "\n".join([line("REQ-1", "CODED", "abc1234", "a/b.py:3", "does it"),
                          line("REQ-2", "BLOCKED-AMR", "abc1234", "a/b.md:3", "Amr picks A, amr-asks item 7")])
        self.assertEqual(check(text, ["REQ-1", "REQ-2"]), [])


if __name__ == "__main__":
    unittest.main()
