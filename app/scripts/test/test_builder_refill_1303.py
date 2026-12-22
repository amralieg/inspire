import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1303_refill_counts_the_open_slots_below_the_live_target(self):
        live = [{"id": str(i), "state": "run", "last_push": 99} for i in range(12)]
        self.assertEqual(sweep.open_slots(live + [{"id": "x", "state": "DONE"}], 100), 2)
        self.assertEqual(sweep.open_slots(live * 2, 100), 0)


if __name__ == "__main__":
    unittest.main()
