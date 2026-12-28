import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "blocked_tsv_check.py"


def run(text):
    with tempfile.NamedTemporaryFile("w", suffix=".tsv", delete=False) as fh:
        fh.write(text)
    return subprocess.run([sys.executable, str(SCRIPT), fh.name], capture_output=True, text=True)


class BlockedTsv(unittest.TestCase):
    def test_good(self):
        good = "REQ-1\tBLOCKED-RUN\tabc1234\tapp/x/y.js:12\tinstaller rejects 50 MB\n" \
               "REQ-2\tBLOCKED-AMR\tabc1234\t\towner decision pending, amr-asks #7\n" \
               "REQ-3\tDONE\tabc1234\t\t\n"
        r = run(good)
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_bad(self):
        for bad in ["REQ-1\tBLOCKED-RUN\tabc1234\t\tno build\n",
                    "REQ-1\tBLOCKED-RUN\tabc1234\tapp/x.js:3\t\n",
                    "REQ-1\tBLOCKED-AMR\tabc1234\t\twaiting\n"]:
            r = run(bad)
            self.assertEqual(r.returncode, 1)
            self.assertIn("REQ-1 BLOCKED", r.stdout)


if __name__ == "__main__":
    unittest.main()
