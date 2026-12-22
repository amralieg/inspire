import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import followup


class Followup(unittest.TestCase):
    def test_failed_run_owes_a_diagnosis_and_a_success_a_read(self):
        self.assertIn("diagnose run 7", followup("FAILED", "7"))
        self.assertIn("read run 7", followup("SUCCESS", "7"))
        self.assertIn("none yet", followup("RUNNING", "7"))
