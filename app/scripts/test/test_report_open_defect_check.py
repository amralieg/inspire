import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "report_open_defect_check.py"


def run(text):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name], capture_output=True, text=True)


class OpenDefect(unittest.TestCase):
    def test_good(self):
        r = run("wscale2 fixed X, Classify 504 open High; wscale3 continues\n"
                "other open Critical, dispatched cls5k\n"
                "all closed\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_bad(self):
        r = run("wscale2 fixed X, Classify 504 open High\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn(":1: open High/Critical defect without", r.stdout)
        self.assertEqual(run("bug open critical, will look\n").returncode, 1)


if __name__ == "__main__":
    unittest.main()
