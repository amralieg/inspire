import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593d(self):
        self.assertEqual(sweep.grant_plan(["a", "b"], {"a": True}), {"a": "grant", "b": "request_access"})


if __name__ == "__main__":
    unittest.main()
