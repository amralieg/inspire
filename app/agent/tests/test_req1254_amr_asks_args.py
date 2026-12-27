import importlib.util
import pathlib
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_conduct_check.py"
spec = importlib.util.spec_from_file_location("coord_conduct_check", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
violations = mod.violations


class AmrAsksScriptTakesArguments(unittest.TestCase):
    def test_req1254_script_reading_stdin_without_args_is_flagged(self):
        s = {"amr_asks_scripts": [{"name": "amr-asks.sh", "reads_stdin": True}]}
        self.assertTrue(any("REQ-1254" in v for v in violations(s)))

    def test_req1254_script_taking_answer_arguments_passes(self):
        s = {"amr_asks_scripts": [{"name": "amr-asks.sh", "reads_stdin": True, "takes_args": True}]}
        self.assertEqual(violations(s), [])

    def test_req1254_script_without_stdin_reads_passes(self):
        s = {"amr_asks_scripts": [{"name": "amr-asks.sh", "reads_stdin": False}]}
        self.assertEqual(violations(s), [])
