import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1323_hand_off_now_from_the_fifth_compaction(self):
        self.assertFalse(sweep.handoff_now(4))
        self.assertTrue(sweep.handoff_now(5))
        self.assertFalse(sweep.handoff_now(None))


if __name__ == "__main__":
    unittest.main()
