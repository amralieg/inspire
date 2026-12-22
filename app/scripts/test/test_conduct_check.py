import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc

class T0976(unittest.TestCase):
    def test_item_absent_from_amr_asks_is_flagged(self):
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 1: open page"), ["walkQ5 SP answers-table grant"])
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 2: walkq5 sp answers-table grant on the SP"), [])


if __name__ == "__main__":
    unittest.main()
