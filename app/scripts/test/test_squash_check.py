import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import squash_check


def run(repo, *args):
    subprocess.run(["git", "-C", repo, "-c", "user.name=t", "-c", "user.email=t@e", *args], check=True, capture_output=True)


def commit(repo, name, text):
    with open(os.path.join(repo, name), "w") as f:
        f.write(text)
    run(repo, "add", name)
    run(repo, "commit", "-m", "c")


class SquashCheck(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        run(self.d, "init", "-q", "-b", "main")
        commit(self.d, "a", "base")
        run(self.d, "branch", "base")

    def test_many_commits_are_flagged(self):
        commit(self.d, "b", "one")
        commit(self.d, "c", "two")
        self.assertTrue(squash_check.violations(self.d, "base", "main", []))

    def test_name_in_history_is_flagged(self):
        commit(self.d, "b", "Acme Corp")
        self.assertTrue(squash_check.violations(self.d, "base", "main", ["acme"]))

    def test_one_clean_commit_passes(self):
        commit(self.d, "b", "clean")
        self.assertEqual(squash_check.violations(self.d, "base", "main", ["acme"], "main"), [])


if __name__ == "__main__":
    unittest.main()
