import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import leak_push_gate as G


def sh(cwd, *a):
    subprocess.run(["git", "-C", cwd, "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


class Req136(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory()
        self.bare, self.w = os.path.join(self.t.name, "bare"), os.path.join(self.t.name, "w")
        subprocess.run(["git", "init", "-q", "--bare", self.bare], check=True)
        subprocess.run(["git", "init", "-q", "-b", "dev", self.w], check=True)
        sh(self.w, "remote", "add", "origin", self.bare)
        open(os.path.join(self.w, "a.txt"), "w").write("clean\n")
        sh(self.w, "add", "."), sh(self.w, "commit", "-qm", "base"), sh(self.w, "push", "-q", "origin", "dev")
        self.names = os.path.join(self.t.name, "names")
        open(self.names, "w").write("zorblax\n")

    def tearDown(self):
        self.t.cleanup()

    def commit(self, text):
        open(os.path.join(self.w, "f.txt"), "w").write(text)
        sh(self.w, "add", "."), sh(self.w, "commit", "-qm", "work")

    def test_a_leaking_commit_blocks_the_push_and_nothing_reaches_the_remote(self):
        self.commit("path /home/zorblax/x\n")
        self.assertEqual(G.main([self.w, self.names, "--branch", "dev", "--push"]), 1)
        _, remote = G.git(self.bare, "log", "--format=%s", "dev")
        self.assertEqual(remote.split(), ["base"])

    def test_a_clean_commit_is_pushed(self):
        self.commit("fine\n")
        self.assertEqual(G.main([self.w, self.names, "--branch", "dev", "--push"]), 0)
        _, remote = G.git(self.bare, "log", "--format=%s", "dev")
        self.assertEqual(remote.split(), ["work", "base"])

    def test_a_leaked_commit_is_reported_with_the_branch_that_holds_it(self):
        self.commit("zorblax\n")
        sh(self.w, "push", "-q", "origin", "dev")
        sh(self.w, "fetch", "-q", "origin")
        [(sha, _)] = G.leaking_commits(self.w, ["zorblax"], "--all")
        self.assertIn("dev", G.branches_holding(self.w, sha))
