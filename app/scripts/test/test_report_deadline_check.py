import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "report_deadline_check.py"


def run(text, *args):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name, *args], capture_output=True, text=True)


class Deadline(unittest.TestCase):
    ARGS = ("--match", "^beat", "--by", "18:10Z", "--need", "cause")

    def test_on_time_with_cause(self):
        r = run("18:05Z beat C75 ETA moved, cause two walks failed\n", *self.ARGS)
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_late(self):
        r = run("18:20Z beat C75 ETA moved, cause two walks failed\n", *self.ARGS)
        self.assertEqual(r.returncode, 1)
        self.assertIn("no line matching", r.stdout)

    def test_missing_cause(self):
        r = run("18:05Z beat C75 ETA moved\n", *self.ARGS)
        self.assertEqual(r.returncode, 1)
        self.assertIn("lacks cause", r.stdout)


if __name__ == "__main__":
    unittest.main()
