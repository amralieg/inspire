import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(HERE, "..", "live_walk"))
from job_retry_guard import no_platform_retries
from serverless_ci import build_payload
from submit_walk import job_spec


class Req1434NoPlatformRetries(unittest.TestCase):
    def test_a_task_the_platform_would_rerun_is_refused(self):
        for task in ({"task_key": "walk", "max_retries": 2}, {"task_key": "walk"}, {"task_key": "walk", "max_retries": 0, "retry_on_timeout": True}):
            with self.assertRaisesRegex(ValueError, "REQ-1434"):
                no_platform_retries({"tasks": [task]})

    def test_walk_and_ci_submits_pass_the_guard(self):
        self.assertEqual(job_spec("n", "/Workspace/x", "https://app", "s.mjs", [])["tasks"][0]["max_retries"], 0)
        self.assertEqual(build_payload("a" * 40, "python", "1/1", "x.py", "/nb", "/snap")["tasks"][0]["max_retries"], 0)


if __name__ == "__main__":
    unittest.main()
