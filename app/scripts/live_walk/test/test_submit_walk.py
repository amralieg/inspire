import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import job_spec


class JobSpec(unittest.TestCase):
    # REQ-1427: a failed walk was run again by the platform, repeating every start the first run made; a walk task never retries.
    def test_walk_task_never_retries(self):
        t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", ["--row", "genie"])["tasks"][0]
        self.assertEqual(t["max_retries"], 0)
        self.assertEqual(t["spark_python_task"]["parameters"][-2:], ["--row", "genie"])


if __name__ == "__main__":
    unittest.main()
