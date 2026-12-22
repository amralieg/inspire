import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from relay_check import unpushed


def git(cwd, *a):
    return subprocess.run(["git", "-C", cwd, "-c", "user.email=a@b", "-c", "user.name=a", *a], capture_output=True, text=True, check=True).stdout.strip()


class RelayCheck(unittest.TestCase):
    def test_req_1334_relayed_sha_must_be_on_a_remote_branch(self):
        with tempfile.TemporaryDirectory() as d:
            remote, work = os.path.join(d, "r.git"), os.path.join(d, "w")
            git(d, "init", "-q", "--bare", remote)
            git(d, "init", "-q", work)
            git(work, "commit", "-q", "--allow-empty", "-m", "one")
            git(work, "remote", "add", "origin", remote)
            git(work, "push", "-q", "origin", "HEAD:refs/heads/dev")
            git(work, "fetch", "-q", "origin")
            pushed = git(work, "rev-parse", "--short", "HEAD")
            git(work, "commit", "-q", "--allow-empty", "-m", "two")
            local = git(work, "rev-parse", "--short", "HEAD")
            self.assertEqual(unpushed(f"relay {pushed} and {local}", work), [local])


if __name__ == "__main__":
    unittest.main()
