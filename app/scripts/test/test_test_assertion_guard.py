import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "test_assertion_guard.py"


def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, check=True).stdout.strip()


class AssertionGuard(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = pathlib.Path(self.tmp.name)
        git(self.repo, "init", "-q")
        git(self.repo, "config", "user.email", "a@b.c")
        git(self.repo, "config", "user.name", "t")
        (self.repo / "tests").mkdir()
        (self.repo / "tests" / "a.test.js").write_text("expect(1).toBe(1);\nexpect(2).toBe(2);\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "base")
        self.base = git(self.repo, "rev-parse", "HEAD")

    def tearDown(self):
        self.tmp.cleanup()

    def run_guard(self):
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "change")
        return subprocess.run([sys.executable, str(SCRIPT), "--repo", str(self.repo), "--base", self.base], capture_output=True, text=True)

    def test_removed_assertion_is_flagged(self):
        (self.repo / "tests" / "a.test.js").write_text("expect(1).toBe(1);\n")
        r = self.run_guard()
        self.assertEqual(r.returncode, 1)
        self.assertIn("tests/a.test.js", r.stdout)

    def test_replaced_assertion_and_added_assertion_pass(self):
        (self.repo / "tests" / "a.test.js").write_text("expect(1).toBe(1);\nexpect(3).toBe(3);\nexpect(4).toBe(4);\n")
        r = self.run_guard()
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout, "")

    def test_non_test_file_ignored(self):
        (self.repo / "x.js").write_text("assert(1)\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "x")
        self.base = git(self.repo, "rev-parse", "HEAD")
        (self.repo / "x.js").write_text("")
        r = self.run_guard()
        self.assertEqual(r.returncode, 0)


if __name__ == "__main__":
    unittest.main()
