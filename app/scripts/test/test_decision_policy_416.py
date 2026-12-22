import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_416(self):
        self.assertEqual(len(set(sweep.STYLES)), 12)
        self.assertEqual(sweep.app_style("entity_matching"), sweep.app_style("entity_matching"))
        self.assertIn(sweep.app_style("root_cause"), sweep.STYLES)


if __name__ == "__main__":
    unittest.main()
