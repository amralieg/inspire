import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_escalation import escalate_after


class WalkEscalation(unittest.TestCase):
    def test_req_0991_past_deadline_routes_to_opus_with_evidence(self):
        d = escalate_after(["w1", "w2"], 1545, 1545)
        self.assertEqual(d, {"builder": "opus", "reason": "gate-failed-twice", "evidence": ["w1", "w2"]})
        self.assertIsNone(escalate_after(["w1"], 1544, 1545))
        self.assertIsNone(escalate_after([], 1600, 1545))


if __name__ == "__main__":
    unittest.main()
