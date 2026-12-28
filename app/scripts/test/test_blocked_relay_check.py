import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "blocked_relay_check.py"


def run(text):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name], capture_output=True, text=True)


class BlockedRelay(unittest.TestCase):
    def test_good(self):
        r = run("fix585r9c BLOCKED at app/backend/x.js:40 missing grant\n"
                "fix1 BLOCKED needs owner call, amr-asks #12\n"
                "fix2 R9 FAIL, next dispatch fix2b\n"
                "fix3 DONE\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_bad_blocked(self):
        r = run("fix585r9c BLOCKED no installable build\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn(":1: BLOCKED relay without", r.stdout)

    def test_bad_fail(self):
        r = run("fix585r9c R9 FAIL on walk\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn("without named next dispatch", r.stdout)


if __name__ == "__main__":
    unittest.main()
