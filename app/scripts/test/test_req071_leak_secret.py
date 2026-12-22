import contextlib
import io
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import leak_scan_ci


def main_with_scanner(source):
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, "leak_scan.py")
        with open(path, "wb") as f:
            f.write(source)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = leak_scan_ci.main(["leak_scan_ci.py", path, d, "origin/main"])
        return code, out.getvalue()


class Req071LeakSecret(unittest.TestCase):
    def test_a_missing_or_wrong_secret_fails_naming_the_secret(self):
        for source in (b"", b"\x89PNG\x00\xff", b"def (:\n"):
            code, out = main_with_scanner(source)
            self.assertEqual(code, 1)
            self.assertIn("LEAK_SCAN_PY", out)

    def test_a_real_scanner_still_decides(self):
        code, out = main_with_scanner(b"print('tree: 0 hit(s)')\nprint('commit messages: 0 hit(s)')\n")
        self.assertEqual(code, 0, out)
        self.assertNotIn("LEAK_SCAN_PY", out)


if __name__ == "__main__":
    unittest.main()
