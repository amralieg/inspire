import importlib.util
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(os.path.dirname(HERE), "inspire_setup.py")
sys.path.insert(0, os.path.dirname(HERE))
MARKER = "DEPLOY_WAIT_MINUTES = 20"


def _load(text, name):
    path = os.path.join(tempfile.mkdtemp(), name + ".py")
    with open(path, "w") as handle:
        handle.write(text)
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _window_seconds(module):
    return module._wait_polls(module.DEPLOY_WAIT_MINUTES) * module.WAIT_POLL_SECONDS


class DeployWait(unittest.TestCase):
    def test_real_installer_waits_twenty_minutes_for_the_deployment(self):
        real = _load(open(SOURCE).read(), "req1262_real")
        self.assertEqual(_window_seconds(real), 20 * 60)

    def test_planted_five_minute_wait_is_caught(self):
        text = open(SOURCE).read()
        self.assertIn(MARKER, text)
        mutant = _load(text.replace(MARKER, "DEPLOY_WAIT_MINUTES = 5"), "req1262_mutant")
        self.assertLess(_window_seconds(mutant), 20 * 60)

    def test_both_deploy_loops_run_for_that_window(self):
        text = open(SOURCE).read()
        self.assertEqual(text.count("for poll in range(_wait_polls(DEPLOY_WAIT_MINUTES)):"), 2)


if __name__ == "__main__":
    unittest.main()
