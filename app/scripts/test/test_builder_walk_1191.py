import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1191(self):
        once = sweep.with_cleanup_rule("goal")
        self.assertIn("delete what you created before you report DONE", once)
        self.assertEqual(sweep.with_cleanup_rule(once), once)


if __name__ == "__main__":
    unittest.main()
