import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import submit_walk


class Redispatch(unittest.TestCase):
    def test_walk_blocked_off_the_runner_is_resubmitted_as_its_next_letter_on_serverless(self):
        name = submit_walk.redispatch_name("walk506d BLOCKED: reinstall SUCCESS, App RUNNING, rows not walked (builder used an Arclet browser; no renderer; PAT bearer denied)")
        self.assertEqual(name, "walk506e")
        spec = submit_walk.job_spec(name, "/Workspace/x", "https://app", "s.mjs", [])
        self.assertEqual(spec["run_name"], "live walk walk506e")
        self.assertEqual(spec["environments"][0]["spec"]["client"], "4")
        self.assertNotIn("new_cluster", spec["tasks"][0])

    def test_walk_blocked_for_another_cause_or_green_is_not_resubmitted(self):
        self.assertIsNone(submit_walk.redispatch_name("walk506d BLOCKED: App STOPPED"))
        self.assertIsNone(submit_walk.redispatch_name("walk506d GREEN: walked on the serverless walk runner"))


if __name__ == "__main__":
    unittest.main()
