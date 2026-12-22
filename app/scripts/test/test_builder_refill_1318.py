import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1318_landing_a_branch_on_dev_is_a_fast_forward_only_command(self):
        self.assertEqual(sweep.fast_forward_command("fixmerge6"), ["git", "merge", "--ff-only", "fixmerge6"])
        self.assertEqual(sweep.fast_forward_command("", "dev"), [])
        self.assertEqual(sweep.fast_forward_command("x", "main"), [])


if __name__ == "__main__":
    unittest.main()
