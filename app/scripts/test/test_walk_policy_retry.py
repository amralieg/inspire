import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy

class T(unittest.TestCase):
    def test_a_platform_retry_of_a_walk_is_refused(self):
        out = os.path.join(tempfile.mkdtemp(), "w1")
        self.assertEqual(walk_policy.claim_first_attempt(out), "")
        self.assertIn("platform retry", walk_policy.claim_first_attempt(out))

if __name__ == "__main__":
    unittest.main()
