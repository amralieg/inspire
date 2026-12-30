import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep


class T(unittest.TestCase):
    def test_req_1216(self):
        self.assertEqual(sweep.cleanup_after_rerun("a", "f", "done"), ["delete app a", "delete folder f"])
        self.assertEqual(sweep.cleanup_after_rerun("a", "f", "WAITING"), [])

    def test_req_1216_reported_only_after_the_rerun_is_done(self):
        row = {"id": "w", "app": "a", "folder": "f"}
        self.assertEqual(sweep.report({"rerun_cleanup": [dict(row, rerun_state="WAITING")]}, 0), [])
        self.assertIn("w: after rerun: delete app a", sweep.report({"rerun_cleanup": [dict(row, rerun_state="DONE")]}, 0))


if __name__ == "__main__":
    unittest.main()
