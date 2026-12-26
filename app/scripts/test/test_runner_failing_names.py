import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import serverless_ci_runner as r


class FailingNames(unittest.TestCase):
    def test_summary_names_failures_when_junit_is_missing(self):
        out = "a/test_x.py::test_one PASSED [ 1%]\na/test_x.py::test_two FAILED [ 2%]\nFAILED a/test_x.py::test_two - boom\nERROR b/test_y.py::test_three\n"
        text = r.summarize(1, out, "/nonexistent/junit.xml")
        self.assertIn("FAILING a/test_x.py::test_two", text)
        self.assertIn("FAILING b/test_y.py::test_three", text)
        self.assertEqual(text.count("FAILING a/test_x.py::test_two"), 1)

    def test_passing_output_names_nothing(self):
        self.assertEqual(r.failing_from_output("a/test_x.py::test_one PASSED [ 1%]\n"), [])


if __name__ == "__main__":
    unittest.main()
