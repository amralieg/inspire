import os, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "nb_freeze_check.py")
NB = "app/agent/agent/dbx_inspire_ai_agent.ipynb"


def git(d, *a):
    subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def put(d, text):
    p = os.path.join(d, NB)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(text)


def merge_repo(d, branch, side_text):
    git(d, "init", "-b", "main")
    put(d, "a\n" * 10)
    git(d, "add", "-A"); git(d, "commit", "-m", "base")
    git(d, "checkout", "-b", branch)
    open(os.path.join(d, "other.txt"), "w").write("x")
    git(d, "add", "-A"); git(d, "commit", "-m", "int")
    git(d, "checkout", "-b", "side", "main")
    put(d, side_text)
    git(d, "add", "-A"); git(d, "commit", "-m", "side")
    git(d, "checkout", branch)
    git(d, "merge", "--no-ff", "side", "-m", "merge")


def run(d, *extra):
    return subprocess.run([sys.executable, SCRIPT, "--repo", d, "--limit", "50", *extra], capture_output=True, text=True)


class NbFreeze(unittest.TestCase):
    def test_notebook_merge_into_int2_at_pre_s1_size_fails(self):
        with tempfile.TemporaryDirectory() as d:
            merge_repo(d, "rc2/int2", "b\n" * 40)
            r = run(d)
            self.assertEqual(r.returncode, 1)
            self.assertIn("D-NBFREEZE", r.stdout)

    def test_smaller_notebook_after_s1_passes(self):
        with tempfile.TemporaryDirectory() as d:
            merge_repo(d, "rc2/int2", "b\n")
            self.assertEqual(run(d).returncode, 0)

    def test_other_target_branch_passes(self):
        with tempfile.TemporaryDirectory() as d:
            merge_repo(d, "feature", "b\n" * 40)
            self.assertEqual(run(d).returncode, 0)


if __name__ == "__main__":
    unittest.main()
