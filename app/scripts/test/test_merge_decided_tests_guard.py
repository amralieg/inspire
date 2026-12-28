import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "merge_decided_tests_guard.py"


def git(repo, *args, check=True):
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, check=check).stdout.strip()


class MergeDecidedTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = pathlib.Path(self.tmp.name)
        git(self.repo, "init", "-q", "-b", "main")
        git(self.repo, "config", "user.email", "a@b.c")
        git(self.repo, "config", "user.name", "t")
        (self.repo / "tests").mkdir()
        self.t = self.repo / "tests" / "a.test.js"
        self.t.write_text("decided\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "base")
        git(self.repo, "checkout", "-qb", "side")
        self.t.write_text("other\n")
        git(self.repo, "commit", "-qam", "side")
        git(self.repo, "checkout", "-q", "main")
        self.t.write_text("decided2\n")
        git(self.repo, "commit", "-qam", "main")

    def tearDown(self):
        self.tmp.cleanup()

    def guard(self, *extra):
        return subprocess.run([sys.executable, str(SCRIPT), "--repo", str(self.repo), "--rev", "HEAD", *extra], capture_output=True, text=True)

    def merge(self, resolution):
        git(self.repo, "merge", "--no-commit", "side", check=False)
        self.t.write_text(resolution)
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "merge")

    def test_conflict_resolved_to_other_side_is_flagged(self):
        self.merge("other\n")
        r = self.guard()
        self.assertEqual(r.returncode, 1)
        self.assertIn("tests/a.test.js", r.stdout)

    def test_conflict_resolved_to_decided_side_passes(self):
        self.merge("decided2\n")
        r = self.guard()
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout, "")

    def test_named_decided_parent(self):
        self.merge("other\n")
        r = self.guard("--decided", "HEAD^2")
        self.assertEqual(r.returncode, 0)

    def two_sided(self, resolution=None):
        git(self.repo, "checkout", "-q", "--orphan", "x")
        git(self.repo, "rm", "-rfq", ".")
        (self.repo / "tests").mkdir(exist_ok=True)
        self.t.write_text("l1\nl2\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "b2")
        git(self.repo, "checkout", "-qb", "side2")
        self.t.write_text("l1\nl2\nbottom\n")
        git(self.repo, "commit", "-qam", "append")
        git(self.repo, "checkout", "-q", "x")
        self.t.write_text("top\nl1\nl2\n")
        git(self.repo, "commit", "-qam", "prepend")
        git(self.repo, "merge", "--no-commit", "side2")
        if resolution is not None:
            self.t.write_text(resolution)
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "merge2")

    def test_clean_two_sided_append_passes(self):
        self.two_sided()
        self.assertEqual(self.t.read_text(), "top\nl1\nl2\nbottom\n")
        r = self.guard()
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_merge_dropping_a_decided_assertion_fails(self):
        self.two_sided("l1\nl2\nbottom\n")
        r = self.guard()
        self.assertEqual(r.returncode, 1)
        self.assertIn("tests/a.test.js", r.stdout)

    def contested_line(self, decided, other, resolution):
        git(self.repo, "checkout", "-q", "--orphan", "y")
        git(self.repo, "rm", "-rfq", ".")
        (self.repo / "tests").mkdir(exist_ok=True)
        self.t.write_text("assert f(a)\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "b3")
        git(self.repo, "checkout", "-qb", "side3")
        self.t.write_text(other)
        git(self.repo, "commit", "-qam", "other")
        git(self.repo, "checkout", "-q", "y")
        self.t.write_text(decided)
        git(self.repo, "commit", "-qam", "decided")
        git(self.repo, "merge", "--no-commit", "side3", check=False)
        self.t.write_text(resolution)
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "merge3")
        return self.guard()

    def test_keep_both_sides_on_one_contested_line_passes(self):
        r = self.contested_line('{"a": 1, "x": 2}\n', '{"a": 1, "y": 3}\n', '{"a": 1, "x": 2, "y": 3}\n')
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_stricter_merged_condition_passes(self):
        r = self.contested_line("assert f(a) and g(a)\n", "assert f(a) and h(a)\n", "assert f(a) and g(a) and h(a)\n")
        self.assertEqual((r.returncode, r.stdout), (0, ""))

    def test_weakened_decided_line_is_flagged(self):
        r = self.contested_line("assert f(a) == 2\n", "assert f(a) >= 1\n", "assert f(a) >= 1\n")
        self.assertEqual(r.returncode, 1)
        self.assertIn("tests/a.test.js", r.stdout)

    def test_non_merge_commit_passes(self):
        r = self.guard()
        self.assertEqual(r.returncode, 0)


if __name__ == "__main__":
    unittest.main()


class Wired(unittest.TestCase):
    def test_D44_premerge_runs_the_merge_decided_tests_guard(self):
        pre = (pathlib.Path(__file__).resolve().parent.parent / "premerge-check.sh").read_text()
        self.assertIn("scripts/merge_decided_tests_guard.py --repo .. --rev HEAD", pre)
