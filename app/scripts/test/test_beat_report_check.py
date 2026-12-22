import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "beat_report_check.py"


def run(text):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name], capture_output=True, text=True)


class BeatReport(unittest.TestCase):
    def test_good(self):
        r = run("beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61% free, family burn $12/h incl builders\nnote other\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_bad(self):
        for line, miss in [("beat 02:35Z rate 4 rows/h, disk 61% free, burn $12/h", "ETA"),
                           ("beat 02:35Z rate 4 rows/h ETA 3.5h, burn $12/h", "disk"),
                           ("beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61%", "burn")]:
            r = run(line + "\n")
            self.assertEqual(r.returncode, 1)
            self.assertIn("beat missing", r.stdout)
            self.assertIn(miss, r.stdout)

    def test_eta_move_needs_cause(self):
        base = "beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61% free, burn $12/h"
        r = run(base + ", ETA moved 13:00Z to 15:30Z\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn("cause of the ETA move", r.stdout)
        r = run(base + ", ETA moved 13:00Z to 15:30Z because two walks failed\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))


if __name__ == "__main__":
    unittest.main()
