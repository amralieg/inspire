import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1328_a_waiting_builder_is_relayed_too(self):
        self.assertEqual(sweep.relay({"id": "walk593d", "state": "WAITING"}, 0, "c87"), "relay to c87: walk593d WAITING")


if __name__ == "__main__":
    unittest.main()
