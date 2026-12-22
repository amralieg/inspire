import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "superseded_open_check.py"
HEAD = "| REQ | Asked | Ask | State | Lane | Evidence | Live | Release | Walk | Kind | Severity |\n"


class SupersededOpen(unittest.TestCase):
    def run_check(self, rows):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "ledger.md"
            p.write_text(HEAD + "".join(rows), encoding="utf-8")
            return subprocess.run([sys.executable, str(SCRIPT), str(p)], capture_output=True, text=True)

    def test_open_superseded_row_is_flagged(self):
        r = self.run_check(["| REQ-9001 | d | a | OPEN |  | State as recorded: x | Superseded: SUPERSEDED [duplicate of REQ-1,REQ-2 (x)] (was In Progress) | r | | issue | High |\n"])
        self.assertEqual(r.returncode, 1)
        self.assertIn("REQ-9001", r.stdout)

    def test_closed_superseded_and_plain_open_rows_pass(self):
        r = self.run_check([
            "| REQ-9002 | d | a | DONE |  | SUPERSEDED [duplicate of REQ-1] | l | r | | issue | High |\n",
            "| REQ-9003 | d | a | OPEN |  | In Progress | l | r | | issue | High |\n",
        ])
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout, "")


if __name__ == "__main__":
    unittest.main()
