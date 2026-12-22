import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_escalation import escalate_after, strike16


class WalkEscalation(unittest.TestCase):
    def test_req_0991_past_deadline_routes_to_opus_with_evidence(self):
        d = escalate_after(["w1", "w2"], 1545, 1545)
        self.assertEqual(d, {"builder": "opus", "reason": "gate-failed-twice", "evidence": ["w1", "w2"]})
        self.assertIsNone(escalate_after(["w1"], 1544, 1545))
        self.assertIsNone(escalate_after([], 1600, 1545))

    def test_req_1000_runs_end_first_then_opus_owns_rows(self):
        live = [{"id": "a", "live": True}, {"id": "b", "live": False}]
        self.assertEqual(strike16(live, False, 1600, 1600), {"action": "wait"})
        ended = [{"id": "a", "live": False}, {"id": "b", "live": False}]
        d = strike16(ended, False, 1600, 1600)
        self.assertEqual((d["close"], d["builder"], d["owns"]), (["a", "b"], "opus", ["REQ-800", "REQ-608 R03"]))
        self.assertEqual(strike16(ended, True, 1600, 1600), {"action": "none"})


if __name__ == "__main__":
    unittest.main()
