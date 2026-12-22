import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import followup


class Followup(unittest.TestCase):
    def test_failed_run_owes_a_diagnosis_and_a_success_a_read(self):
        self.assertIn("diagnose run 7", followup("FAILED", "7"))
        self.assertIn("read run 7", followup("SUCCESS", "7"))
        self.assertIn("none yet", followup("RUNNING", "7"))


class FollowupCli(unittest.TestCase):
    def test_cli_reads_the_run_state_and_names_the_follow_up(self):
        import json, stat, subprocess, tempfile
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        for state, want in (("FAILED", "diagnose run 9"), ("SUCCESS", "read run 9")):
            with tempfile.TemporaryDirectory() as d:
                fake = os.path.join(d, "databricks")
                open(fake, "w").write("#!/bin/sh\necho '%s'\n" % json.dumps({"state": {"life_cycle_state": "TERMINATED", "result_state": state}}))
                os.chmod(fake, os.stat(fake).st_mode | stat.S_IEXEC)
                out = subprocess.run([sys.executable, os.path.join(here, "submit_walk.py"), "--followup", "9", "--profile", "p"], env={**os.environ, "PATH": d + os.pathsep + os.environ["PATH"]}, capture_output=True, text=True)
                self.assertIn(want, out.stdout)
