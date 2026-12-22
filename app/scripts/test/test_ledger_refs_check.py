import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ledger_refs_check import unrowed

LEDGER = "| REQ-100 | a |\n| REQ-C65-001 | b |\nwalk text mentions REQ-C65-005 in a note\n"


class LedgerRefsCheck(unittest.TestCase):
    # REQ-1224: an id walks and code cite that has no ledger row of its own is flagged.
    def test_cited_id_without_a_row_is_flagged(self):
        got = unrowed(LEDGER, {"walk.md": "checks REQ-C65-005 and REQ-C65-001"})
        self.assertEqual(got, {"walk.md": ["REQ-C65-005"]})

    def test_ids_with_rows_pass(self):
        self.assertEqual(unrowed(LEDGER, {"walk.md": "REQ-C65-001 only"}), {})


if __name__ == "__main__":
    unittest.main()
