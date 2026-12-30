import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "rc_status.py"
HEAD = "REQ\tmerged_sha\tci_run_id\tci_profile\twalk_run_id\twalk_profile\ttag\n"
LEDGER = "- A-1 | RC2 | DONE | one\n- A-2 | RC2 | DEV | two\n| B-1 | x | y | DONE | z |\n"


def git(d, *a):
    return subprocess.run(["git", "-C", d, *a], check=True, capture_output=True, text=True).stdout.strip()


class RcStatus(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory()
        d = self.t.name
        git(d, "init", "-q", "-b", "dev")
        git(d, "config", "user.email", "a@b.c")
        git(d, "config", "user.name", "t")
        git(d, "commit", "-q", "--allow-empty", "-m", "m")
        self.sha = git(d, "rev-parse", "HEAD")
        git(d, "tag", "v1")
        self.d = d

    def run_it(self, ledger, proofs, *flags):
        p = pathlib.Path(self.d)
        (p / "l.md").write_text(ledger)
        (p / "p.tsv").write_text(proofs)
        (p / "s.txt").write_text("A-1\nA-2\nB-1\n---\n")
        r = subprocess.run([sys.executable, str(SCRIPT), "--ledger", str(p / "l.md"), "--proofs", str(p / "p.tsv"),
                            "--scope", str(p / "s.txt"), "--repo", self.d, "--dev-ref", "dev", *flags],
                           capture_output=True, text=True)
        return r, (p / "l.md").read_text()

    def full(self, walk="w1"):
        return HEAD + f"A-1\t{self.sha}\tc1\tp\t{walk}\tp\tv1\nB-1\t{self.sha}\tc1\tp\t{walk}\tp\tv1\n"

    def test_full_proofs_stay_done(self):
        r, out = self.run_it(LEDGER, self.full(), "--write")
        self.assertEqual(out, LEDGER)
        r, _ = self.run_it(LEDGER, self.full(), "--check")
        self.assertEqual(r.returncode, 0)
        r, _ = self.run_it(LEDGER, self.full())
        self.assertIn("RC-1 2/3 DONE", r.stdout)

    def test_missing_walk_becomes_dev(self):
        r, out = self.run_it(LEDGER, self.full(walk=""), "--write")
        self.assertEqual(out, "- A-1 | RC2 | DEV | one\n- A-2 | RC2 | DEV | two\n| B-1 | x | y | DEV | z |\n")

    def test_check_fails_without_proofs(self):
        r, _ = self.run_it(LEDGER, HEAD, "--check")
        self.assertEqual(r.returncode, 1)
        self.assertIn("A-1", r.stdout)

    def test_scope_counts_only_req_table_rows(self):
        ledger = ("- A-1 | RC2 | DEV | list row\n| X-9 | a | b | DEV | z |\n"
                  "| REQ-1 | a | b | DEV | z |\n| REQ-2 | a | b | OUT | z |\n| REQ-3 | a | b |  | z |\n")
        r, _ = self.run_it(ledger, HEAD)
        self.assertIn("SCOPE: 1/2 open", r.stdout)

    def test_non_rc1_done_row_unchanged(self):
        ledger = LEDGER + "- Z-1 | RC2 | DONE | outside\n"
        r, out = self.run_it(ledger, HEAD, "--write")
        self.assertIn("- Z-1 | RC2 | DONE | outside", out)
        self.assertIn("- A-1 | RC2 | DEV | one", out)
        r, _ = self.run_it("- Z-1 | RC2 | DONE | outside\n", HEAD, "--check")
        self.assertEqual(r.returncode, 0)

    def test_snapshot_keeps_history_and_tags_so_proofs_verify(self):
        sys.path.insert(0, str(SCRIPT.parent))
        import serverless_ci
        import serverless_ci_runner
        (pathlib.Path(self.d) / "f.txt").write_text("x")
        git(self.d, "add", "f.txt")
        git(self.d, "commit", "-q", "-m", "n")
        head = git(self.d, "rev-parse", "HEAD")
        with tempfile.TemporaryDirectory() as out:
            tgz = pathlib.Path(out) / "s.tgz"
            root = pathlib.Path(out) / "root"
            root.mkdir()
            serverless_ci.archive(self.d, head, str(tgz))
            subprocess.run(["tar", "-xzf", str(tgz), "-C", str(root)], check=True)
            self.assertTrue(serverless_ci_runner.init_git(str(root)))
            self.assertFalse((root / ".ci_git").exists())
            self.assertEqual(git(str(root), "rev-parse", "HEAD"), head)
            self.assertEqual(git(str(root), "ls-files"), "f.txt")
            self.assertEqual(git(str(root), "ls-tree", "--name-only", "HEAD"), "f.txt")
            proof = {"merged_sha": self.sha, "ci_run_id": "1", "walk_run_id": "2", "tag": "v1"}
            sys.path.insert(0, str(SCRIPT.parent))
            import rc_status
            self.assertTrue(rc_status.proven(proof, str(root), "HEAD"))
            self.assertFalse(rc_status.proven(dict(proof, tag="v2"), str(root), "HEAD"))

    def test_archive_of_a_repo_without_tags(self):
        sys.path.insert(0, str(SCRIPT.parent))
        import serverless_ci
        git(self.d, "tag", "-d", "v1")
        with tempfile.TemporaryDirectory() as out:
            serverless_ci.archive(self.d, self.sha, str(pathlib.Path(out) / "s.tgz"))

    def test_repo_ledger_has_no_unproven_done(self):
        sys.path.insert(0, str(SCRIPT.parent))
        import rc_status
        self.assertEqual(rc_status.main(["--check", "--dev-ref", "HEAD"]), 0)


if __name__ == "__main__":
    unittest.main()
