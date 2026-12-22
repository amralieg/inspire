import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import merge_notebook_guard as guard


def git(repo, *args):
    subprocess.run(["git", "-C", repo, *args], check=True, capture_output=True)


class MergeGuardRerere(unittest.TestCase):
    def test_req_294_the_guard_refuses_a_repo_with_rerere_on_and_passes_with_it_off(self):
        with tempfile.TemporaryDirectory() as repo:
            git(repo, "init", "-q")
            git(repo, "config", "user.email", "a@example.com")
            git(repo, "config", "user.name", "a")
            git(repo, "commit", "-q", "--allow-empty", "-m", "x")
            self.assertFalse(guard.rerere_on(repo))
            self.assertEqual(guard.main(["--repo", repo]), 0)
            git(repo, "config", "rerere.enabled", "true")
            self.assertTrue(guard.rerere_on(repo))
            self.assertEqual(guard.main(["--repo", repo]), 1)


if __name__ == "__main__":
    unittest.main()
