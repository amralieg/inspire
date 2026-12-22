import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_414(self):
        self.assertEqual(sweep.ai_kind(" Root-cause agent "), "root_cause")
        self.assertEqual(len({sweep.ai_kind(k) for k in sweep.AI_KINDS}), 8)
        with self.assertRaises(KeyError):
            sweep.ai_kind("nope")


if __name__ == "__main__":
    unittest.main()
