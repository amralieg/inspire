import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from repo_root_check import main, stray


def repo_with(names):
    d = tempfile.mkdtemp(prefix="root_check_")
    subprocess.run(["git", "-C", d, "init", "-q"], check=True)
    for n in names:
        p = os.path.join(d, n)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w").close()
    subprocess.run(["git", "-C", d, "add", "-A"], check=True)
    subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.hooksPath=/dev/null", "commit", "-q", "-m", "x"], check=True)
    return d


class RepoRootCheck(unittest.TestCase):
    # REQ-0944: a reports/ folder at the repo root is flagged, so the root layout test cannot fail silently on every compare.
    def test_must_fail_a_reports_folder_at_the_root_is_flagged(self):
        d = repo_with(["README.md", "app/a.txt", "reports/r1.md", ".gitignore"])
        self.assertEqual(stray(["README.md", "app", "reports", ".gitignore"]), ["reports"])
        self.assertEqual(main(["x", d]), 1)

    def test_must_keep_the_documented_root_passes(self):
        d = repo_with(["README.md", "LICENSE", "CLAUDE.md", "inspire_installer.py", "app/a.txt", ".gitignore", ".github/w.yml"])
        self.assertEqual(main(["x", d]), 0)


if __name__ == "__main__":
    unittest.main()
