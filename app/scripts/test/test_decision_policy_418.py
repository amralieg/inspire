import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_418(self):
        self.assertTrue(sweep.per_user_offered({"row_filters": ["f"]}))
        self.assertTrue(sweep.per_user_offered({"column_masks": ["m"]}))
        self.assertFalse(sweep.per_user_offered({}))


if __name__ == "__main__":
    unittest.main()
