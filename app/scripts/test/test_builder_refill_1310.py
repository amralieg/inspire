import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1310_one_plan_closes_the_finished_and_keeps_fourteen_live(self):
        rows = [{"id": "a", "state": "DONE"}] + [{"id": str(i), "state": "run", "last_push": 99} for i in range(13)]
        self.assertEqual(sweep.refill_plan(rows, 100), {"close": ["a"], "open": 1, "target": 14})


if __name__ == "__main__":
    unittest.main()
