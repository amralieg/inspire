import os, sys, unittest
LIVE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "live_walk")
sys.path.insert(0, LIVE)
sys.path.insert(0, os.path.join(LIVE, "test"))
import test_submit_walk
from submit_walk import job_spec


class WalkTaskRetries1434(unittest.TestCase):
    def test_serverless_and_classic_walk_tasks_never_retry(self):
        for classic in (None, {"node_type_id": "nt", "spark_version": "sv"}):
            t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", [], classic=classic)["tasks"][0]
            self.assertEqual(t["max_retries"], 0)

    def test_live_walk_submit_suite_passes(self):
        res = unittest.TextTestRunner(stream=open(os.devnull, "w")).run(unittest.defaultTestLoader.loadTestsFromModule(test_submit_walk))
        self.assertTrue(res.wasSuccessful(), res.failures + res.errors)


if __name__ == "__main__":
    unittest.main()
