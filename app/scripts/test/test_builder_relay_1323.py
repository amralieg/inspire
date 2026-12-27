import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1323_hand_off_now_from_the_fifth_compaction(self):
        self.assertFalse(sweep.handoff_now(4))
        self.assertTrue(sweep.handoff_now(5))
        self.assertFalse(sweep.handoff_now(None))

    def test_req_1323_report_hands_off_and_relays_every_waiting_builder(self):
        rows = [{"id": i, "state": "WAITING"} for i in ("walk620g", "fixe2e01c", "walkdevH")]
        out = sweep.report({"handover": {"compactions": 5}, "builders": rows, "relay_to": "c87"}, 0)
        self.assertEqual(out[0], "handover: rollover")
        self.assertEqual([m for m in out if m.startswith("relay to")], [f"relay to c87: {i} WAITING" for i in ("walk620g", "fixe2e01c", "walkdevH")])


if __name__ == "__main__":
    unittest.main()
