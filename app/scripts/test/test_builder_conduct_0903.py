import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0903(self):
        self.assertTrue(sweep.past_due("", "2026-12-14T02:00Z", "2026-12-14T02:01Z"))
        self.assertFalse(sweep.past_due("2026-12-14T01:50Z", "2026-12-14T02:00Z", "2026-12-14T02:01Z"))
        self.assertFalse(sweep.past_due("", "2026-12-14T02:00Z", "2026-12-14T01:00Z"))


if __name__ == "__main__":
    unittest.main()
