import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc

class T0976(unittest.TestCase):
    def test_item_absent_from_amr_asks_is_flagged(self):
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 1: open page"), ["walkQ5 SP answers-table grant"])
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 2: walkq5 sp answers-table grant on the SP"), [])

class T0983(unittest.TestCase):
    def test_deadline_needs_run_ids_or_a_split(self):
        d = datetime.datetime(2026, 12, 14, 15, 15)
        late = d + datetime.timedelta(minutes=1)
        self.assertIsNone(cc.deadline_breach(d, d, [], ["my-aws"]))
        self.assertIsNone(cc.deadline_breach(d, late, ["r1"], ["my-aws"]))
        self.assertEqual(cc.deadline_breach(d, late, [], ["my-aws"]), "split the walks across two profiles")
        self.assertEqual(cc.deadline_breach(d, late, [], ["my-aws", "my-gcp"]), "run ids missing past the deadline")


if __name__ == "__main__":
    unittest.main()
