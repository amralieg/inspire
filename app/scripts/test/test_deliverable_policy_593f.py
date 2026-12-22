import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593f(self):
        self.assertEqual(sweep.deck_sections(), ["Problem/Opportunity", "Solution", "Benefits", "Value", "Business value disclaimer"])


if __name__ == "__main__":
    unittest.main()
