import os, subprocess, sys, tempfile, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "one_rc_check.py")


def git(d, *a):
    subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def commit(d, name):
    open(os.path.join(d, name), "w").write(name)
    git(d, "add", "-A"); git(d, "commit", "-m", name)


def run(d, version="1.2.3"):
    return subprocess.run([sys.executable, SCRIPT, "--repo", d, "--version", version], capture_output=True, text=True)


def repo(d):
    git(d, "init", "-b", "main")
    commit(d, "base")


class OneRc(unittest.TestCase):
    def test_two_published_rcs_fail(self):
        with tempfile.TemporaryDirectory() as d:
            repo(d)
            git(d, "tag", "v1.2.3-rc.1"); commit(d, "x"); git(d, "tag", "v1.2.3-rc.2")
            r = run(d)
            self.assertEqual(r.returncode, 1)
            self.assertIn("D-ONE-RC", r.stdout)

    def test_rc_without_agentic_merge_fails(self):
        with tempfile.TemporaryDirectory() as d:
            repo(d)
            git(d, "checkout", "-b", "rc3/agentic-app"); commit(d, "agentic")
            git(d, "checkout", "main"); git(d, "tag", "v1.2.3-rc.1")
            self.assertEqual(run(d).returncode, 1)

    def test_single_rc_with_agentic_passes(self):
        with tempfile.TemporaryDirectory() as d:
            repo(d)
            git(d, "checkout", "-b", "rc3/agentic-app"); commit(d, "agentic")
            git(d, "checkout", "main"); git(d, "merge", "--no-ff", "rc3/agentic-app", "-m", "m")
            git(d, "tag", "v1.2.3-rc.1")
            self.assertEqual(run(d).returncode, 0)

    def test_other_version_tags_ignored(self):
        with tempfile.TemporaryDirectory() as d:
            repo(d)
            git(d, "tag", "v1.2.3-rc.1"); git(d, "tag", "v1.2.4-rc.1"); git(d, "tag", "v1.2.4-rc.2")
            self.assertEqual(run(d).returncode, 0)


if __name__ == "__main__":
    unittest.main()
