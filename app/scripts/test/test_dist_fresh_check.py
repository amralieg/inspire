import os, subprocess, sys, tempfile, unittest
S = os.path.join(os.path.dirname(__file__), "..", "dist_fresh_check.py")


def git(d, *a):
    subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def commit(d, rel, text):
    p = os.path.join(d, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(text)
    git(d, "add", "-A")
    git(d, "commit", "-m", rel + text)


def check(d):
    return subprocess.run([sys.executable, S, "--repo", d, "--src", "src", "--dist", "dist"], capture_output=True, text=True)


class DistFresh(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        git(self.d, "init", "-q")

    def test_1131_source_changed_after_the_dist_fails(self):
        commit(self.d, "src/a.js", "1")
        commit(self.d, "dist/a.js", "1")
        commit(self.d, "src/a.js", "2")
        r = check(self.d)
        self.assertEqual(r.returncode, 1)
        self.assertIn("src", r.stdout)

    def test_1131_dist_rebuilt_after_the_source_passes(self):
        commit(self.d, "src/a.js", "1")
        commit(self.d, "dist/a.js", "1")
        commit(self.d, "src/a.js", "2")
        commit(self.d, "dist/a.js", "2")
        self.assertEqual(check(self.d).returncode, 0)

    def test_1131_no_dist_at_all_fails(self):
        commit(self.d, "src/a.js", "1")
        self.assertEqual(check(self.d).returncode, 1)

    def test_1131_premerge_runs_the_check_on_the_frontend_build(self):
        line = open(os.path.join(os.path.dirname(__file__), "..", "premerge-check.sh")).read()
        self.assertIn("scripts/dist_fresh_check.py --repo . --src frontend/src --src frontend/index.html --dist frontend/dist", line)


if __name__ == "__main__":
    unittest.main()
