import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_PATCH_6A(self):
        self.assertEqual(sweep.patch_steps("1.6.2"), ["reinstall 1.6.2 with INSPIRE_SCHEMA empty", "grant the App service principal Can Query on a Claude chat endpoint"])


if __name__ == "__main__":
    unittest.main()
