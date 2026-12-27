import importlib.util
import pathlib
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_conduct_check.py"
sys.path.insert(0, str(SCRIPT.parent))
spec = importlib.util.spec_from_file_location("coord_conduct_check", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
violations = mod.violations


def script(body):
    with tempfile.NamedTemporaryFile("w", suffix=".sh", delete=False) as f:
        f.write(body)
    return f.name


class AmrAsksScriptTakesArguments(unittest.TestCase):
    def test_req1254_script_reading_stdin_without_args_is_flagged(self):
        s = {"amr_asks_script": script('#!/bin/bash\nread -p "ok? " a\n')}
        self.assertTrue(any("REQ-1254" in v for v in violations(s)))

    def test_req1254_script_taking_answer_arguments_passes(self):
        s = {"amr_asks_script": script('#!/bin/bash\na="$1"\necho "$a"\n')}
        self.assertEqual(violations(s), [])

    def test_req1254_script_without_stdin_reads_passes(self):
        s = {"amr_asks_script": script('#!/bin/bash\necho "$1"\n')}
        self.assertEqual(violations(s), [])
