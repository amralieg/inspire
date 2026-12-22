import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ledger_publish import normalize_state


class SupersededRow(unittest.TestCase):
    # REQ-0812: a row whose evidence says SUPERSEDED [duplicate of ...] publishes as SUPERSEDED, not DONE.
    def row(self, state, evidence):
        return ["REQ-0812", "t", "ask", state, "", evidence, ""]

    def test_marked_duplicate_publishes_superseded(self):
        out = normalize_state(self.row("DONE", "SUPERSEDED [duplicate of REQ-0817] (was merged)"))
        self.assertEqual(out[3], "SUPERSEDED")
        self.assertEqual(out[3], normalize_state(self.row("DONE", "SUPERSEDED [duplicate of REQ-0817]"), "closed")[3])

    def test_plain_done_row_stays_done(self):
        self.assertEqual(normalize_state(self.row("DONE", "merged on dev"))[3], "DONE")


if __name__ == "__main__":
    unittest.main()
