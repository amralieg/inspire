import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593c(self):
        self.assertEqual(sweep.infographic_plan()["sections"], ["what", "why", "benefit", "value"])
        self.assertTrue(sweep.infographic_plan()["in_pdf"])
        self.assertFalse(sweep.infographic_plan(False)["in_pdf"])


if __name__ == "__main__":
    unittest.main()
