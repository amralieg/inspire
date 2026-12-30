import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1330_a_relay_names_the_fix_commit_when_there_is_one(self):
        self.assertEqual(sweep.relay({"id": "fixmvp1015e", "state": "WAITING", "fix": "1e4acf723abcdef"}, 0, "c87"), "relay to c87: fixmvp1015e WAITING (fix 1e4acf723)")
        self.assertEqual(sweep.relay({"id": "a", "state": "WAITING"}, 0, "c87"), "relay to c87: a WAITING")


if __name__ == "__main__":
    unittest.main()
