import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_596(self):
        self.assertEqual(sweep.missing_permissions({"create_job": True, "run_job": True, "create_app": True, "run_app": True}), [])
        self.assertEqual(sweep.missing_permissions({"create_job": True}), ["run_job", "create_app", "run_app"])


if __name__ == "__main__":
    unittest.main()
