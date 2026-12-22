import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_594(self):
        self.assertTrue(all(sweep.formula_visible(s) for s in ("scope", "value", "review")))


if __name__ == "__main__":
    unittest.main()
