import importlib.util
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(os.path.dirname(HERE), "inspire_setup.py")
sys.path.insert(0, os.path.dirname(HERE))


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


class ComputeWaitIsThirtyMinutes(unittest.TestCase):
    def test_d_g17_6_4a_compute_window_is_exactly_thirty_minutes(self):
        self.assertEqual(_window_seconds(_load(open(SOURCE).read(), "dg176_real")), 30 * 60)

    def test_d_g17_6_4a_a_twenty_nine_minute_wait_is_caught(self):
        text = open(SOURCE).read()
        mutant = _load(text.replace("COMPUTE_WAIT_MINUTES = 30", "COMPUTE_WAIT_MINUTES = 29"), "dg176_mutant")
        self.assertNotEqual(_window_seconds(mutant), 30 * 60)


if __name__ == "__main__":
    unittest.main()
