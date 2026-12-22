import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593a(self):
        self.assertEqual(sweep.identity_for("run_job"), "app_sp")
        self.assertEqual(sweep.identity_for("read_data"), "user")
        self.assertEqual(sweep.identity_for("discover"), "user")


if __name__ == "__main__":
    unittest.main()
