import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import serverless_ci_runner as r


class TimedUi(unittest.TestCase):
    def test_wall_clock_files_run_alone_and_the_rest_share(self):
        with tempfile.TemporaryDirectory() as d:
            for name, body in (("a.mjs", "x.waitFor({ timeout: 1000 })"), ("b.mjs", "new PerformanceObserver(f)"), ("c.mjs", "plain")):
                with open(os.path.join(d, name), "w") as fh:
                    fh.write(body)
            timed, shared = r.split_timed_ui(d, ["a.mjs", "b.mjs", "c.mjs"])
        self.assertEqual((timed, shared), (["a.mjs", "b.mjs"], ["c.mjs"]))
        self.assertIn("--test-concurrency=1", r.serial_cmd(r.NODE_CMD["frontend"][2]))
        self.assertNotIn("--test-concurrency=3", r.serial_cmd(r.NODE_CMD["frontend"][2]))
