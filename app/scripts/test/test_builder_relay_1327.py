import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1327_a_blocked_builder_is_relayed_to_the_next_coordinator(self):
        self.assertEqual(sweep.relay({"id": "walkdevI", "state": "BLOCKED"}, 0, "c87"), "relay to c87: walkdevI BLOCKED")
        self.assertIsNone(sweep.relay({"id": "x", "state": "DONE"}, 0, "c87"))


if __name__ == "__main__":
    unittest.main()
