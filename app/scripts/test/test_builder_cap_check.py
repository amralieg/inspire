import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "builder_cap_check.py"


def run(text):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name], capture_output=True, text=True)


class BuilderCap(unittest.TestCase):
    def test_seventh_at_ceiling_flagged(self):
        r = run("18:30Z builders=6 spawn=1 burn=$16 ceiling=$16\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn("builder 7", r.stdout)

    def test_sixth_or_low_burn_passes(self):
        r = run("18:30Z builders=5 spawn=1 burn=$16 ceiling=$16\n18:40Z builders=6 spawn=1 burn=$8 ceiling=$16\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))


if __name__ == "__main__":
    unittest.main()
