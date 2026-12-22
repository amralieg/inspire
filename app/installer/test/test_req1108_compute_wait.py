import importlib.util
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(os.path.dirname(HERE), "inspire_setup.py")
sys.path.insert(0, os.path.dirname(HERE))
MARKER = "COMPUTE_WAIT_MINUTES = 30"


def _load(text, name):
    path = os.path.join(tempfile.mkdtemp(), name + ".py")
    with open(path, "w") as handle:
        handle.write(text)
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _window_seconds(module):
    return module._wait_polls(module.COMPUTE_WAIT_MINUTES) * module.WAIT_POLL_SECONDS


class ComputeWait(unittest.TestCase):
    def test_real_installer_waits_longer_than_the_five_minutes_that_failed_a_walk(self):
        real = _load(open(SOURCE).read(), "req1108_real")
        self.assertGreater(_window_seconds(real), 5 * 60)

    def test_planted_five_minute_wait_is_caught(self):
        text = open(SOURCE).read()
        self.assertIn(MARKER, text)
        mutant = _load(text.replace(MARKER, "COMPUTE_WAIT_MINUTES = 5"), "req1108_mutant")
        self.assertLessEqual(_window_seconds(mutant), 5 * 60)

    def test_the_wait_loop_runs_for_that_window(self):
        text = open(SOURCE).read()
        self.assertIn("for poll in range(_wait_polls(COMPUTE_WAIT_MINUTES)):", text)


if __name__ == "__main__":
    unittest.main()
