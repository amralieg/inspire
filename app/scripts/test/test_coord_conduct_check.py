import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_conduct_check import violations


class CoordConductCheck(unittest.TestCase):
    def test_req0822_builder_without_run_id_is_flagged(self):
        bad = {"builders": [{"name": "w1", "state": "running"}]}
        good = {"builders": [{"name": "w1", "state": "running", "run_id": "r1"}, {"name": "w2", "state": "closed"}]}
        self.assertTrue(any("REQ-0822" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])
