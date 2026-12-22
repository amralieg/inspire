import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0933(self):
        self.assertTrue(sweep.beat_has_milestones({"milestones": [{"name": "rc", "date": "2026-12-15"}]}))
        self.assertFalse(sweep.beat_has_milestones({"milestones": [{"name": "rc"}]}))
        self.assertFalse(sweep.beat_has_milestones({}))


if __name__ == "__main__":
    unittest.main()
