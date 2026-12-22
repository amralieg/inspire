import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from gate_record_check import problems


class GateRecordCheck(unittest.TestCase):
    def test_d_gates_record_needs_sha_times_exit_and_budget_over_72(self):
        good = {"sha": "a", "start": "t0", "end": "t1", "exit": 0, "budget_min": 90}
        self.assertEqual(problems(good), [])
        self.assertEqual(problems({**good, "budget_min": 40}), ["budget_min must exceed the measured 72 min"])
        self.assertEqual(problems({"budget_min": 90}), ["missing sha", "missing start", "missing end", "missing exit"])


if __name__ == "__main__":
    unittest.main()
