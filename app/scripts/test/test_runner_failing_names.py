import os
import re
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


class LivewalkDeps(unittest.TestCase):
    def test_livewalk_ships_the_deps_of_every_package_a_standing_scenario_test_lives_in(self):
        src = open(os.path.join(os.path.dirname(__file__), "..", "live_walk", "standingScenarios.mjs")).read()
        pkgs = {"/".join(t.split("/")[:2]) for t in re.findall(r"test: '([^']+)'", src)}
        self.assertTrue(pkgs)
        self.assertLessEqual(pkgs, set(r.DEPS_DIRS["livewalk"]))
