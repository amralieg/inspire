import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "feature_done_deadline_check.py"
HEAD = "| REQ | Asked | Ask | State | Lane | Evidence | Live | Release | Walk | Kind | Severity |\n"


def row(n, state, kind):
    return f"| REQ-{n} | d | a | {state} |  | e | l | r | | {kind} | High |\n"


class FeatureDoneDeadline(unittest.TestCase):
    def run_check(self, rows, *extra):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "ledger.md"
            p.write_text(HEAD + "".join(rows), encoding="utf-8")
            return subprocess.run([sys.executable, str(SCRIPT), str(p), "--deadline", "2026-12-14T19:00Z", *extra], capture_output=True, text=True)

    def test_no_feature_done_after_deadline_is_flagged(self):
        r = self.run_check([row(1, "OPEN", "feature"), row(2, "DONE", "issue")], "--now", "2026-12-14T19:30Z")
        self.assertEqual(r.returncode, 1)
        self.assertIn("0 of 1", r.stdout)

    def test_feature_done_passes(self):
        r = self.run_check([row(1, "DONE", "feature")], "--now", "2026-12-14T19:30Z")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout, "")

    def test_before_deadline_passes(self):
        r = self.run_check([row(1, "OPEN", "feature")], "--now", "2026-12-14T18:00Z")
        self.assertEqual(r.returncode, 0)

    def test_min_count(self):
        r = self.run_check([row(1, "DONE", "feature")], "--now", "2026-12-14T19:30Z", "--min", "2")
        self.assertEqual(r.returncode, 1)


if __name__ == "__main__":
    unittest.main()
