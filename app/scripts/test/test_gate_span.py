import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import serverless_ci as ci

SHA = "a" * 40


class Api:
    def __init__(self, result):
        self.result, self.posts = result, []

    def post(self, path, body):
        self.posts.append(body)
        return {"run_id": 7}

    def get(self, path):
        return {"state": {"life_cycle_state": "TERMINATED", "result_state": self.result}, "start_time": 1000, "end_time": 4000}


class GateSpan(unittest.TestCase):
    def run_gate(self, result):
        orig = ci.submit
        ci.submit = lambda args, api, created=None: api.post("", {}) and 7 or 7
        try:
            lines = []
            rc = ci.gate(SHA, ".", ["p"], ["backend"], {"p": Api(result)}, poll=0, out=lines.append)
        finally:
            ci.submit = orig
        return rc, lines

    def test_gate_line_records_start_end_and_exit(self):
        rc, lines = self.run_gate("SUCCESS")
        self.assertEqual(rc, 0)
        self.assertIn("start=1000 end=4000 exit=SUCCESS", lines[0])

    def test_failed_run_records_its_exit(self):
        rc, lines = self.run_gate("FAILED")
        self.assertEqual(rc, 1)
        self.assertIn("exit=FAILED", lines[0])


if __name__ == "__main__":
    unittest.main()
