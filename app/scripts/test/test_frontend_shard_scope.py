import pathlib
import contextlib
import io
import subprocess
import tempfile
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import frontend_shard_scope as fs



class UnprovenShards(unittest.TestCase):
    def test_missing_shard_listed(self):
        self.assertEqual(fs.unproven(["7/47", "24/47"], "frontend 7/47 run 116077533567535 PASS\n"), ["24/47"])

    def test_all_proven(self):
        text = "frontend 7/47 run 116077533567535 PASS\nfrontend 24/47 run 78045993298349 PASS\n"
        self.assertEqual(fs.unproven(["7/47", "24/47"], text), [])

    def test_red_or_idless_line_does_not_prove(self):
        self.assertEqual(fs.unproven(["24/47"], "frontend 24/47 run 78045993298349 FAIL\nfrontend 24/47 PASS\n"), ["24/47"])

    def test_prefix_shard_does_not_prove(self):
        self.assertEqual(fs.unproven(["4/47"], "frontend 24/47 run 78045993298349 PASS\n"), ["4/47"])


def git(repo, *args):
    return subprocess.run(["git", "-C", repo] + list(args), capture_output=True, text=True, check=True).stdout.strip()


def write(repo, rel, text):
    p = pathlib.Path(repo, rel)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)


def build_merge(repo):
    git(repo, "init", "-q", "-b", "main")
    git(repo, "config", "user.email", "a@b.c")
    git(repo, "config", "user.name", "t")
    write(repo, "app/backend/server.js", "x\n")
    write(repo, "app/frontend/src/pages/RunPage.jsx", "export default 1\n")
    write(repo, "app/frontend/src/pages/Other.jsx", "export default 2\n")
    for i in range(60):
        write(repo, "app/frontend/test/ui/t%02d.ui.test.mjs" % i, "import '../../src/pages/RunPage.jsx'\n" if i == 30 else "// t\n")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "base")
    git(repo, "checkout", "-qb", "feat")
    write(repo, "app/frontend/src/pages/RunPage.jsx", "export default 3\n")
    git(repo, "commit", "-qam", "change")
    git(repo, "checkout", "-q", "main")
    write(repo, "app/backend/side.js", "y\n")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "side")
    git(repo, "merge", "-q", "--no-ff", "-m", "merge", "feat")


class MergeScope(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = self.tmp.name
        build_merge(self.repo)

    def tearDown(self):
        self.tmp.cleanup()

    def run_main(self, results=""):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = fs.main(["x", self.repo, "HEAD", results])
        return code, out.getvalue()

    def test_lists_only_the_shard_holding_the_importing_test(self):
        shards = fs.frontend_shards(self.repo, "HEAD^1", "HEAD")
        self.assertEqual(len(shards), 1)
        self.assertTrue(shards[0].endswith("/3"))

    def test_refuses_with_only_another_shard_proven(self):
        shard = fs.frontend_shards(self.repo, "HEAD^1", "HEAD")[0]
        other = "1/3" if shard != "1/3" else "2/3"
        write(self.repo, "res.txt", "frontend %s run 116077533567535 PASS\n" % other)
        code, text = self.run_main(self.repo + "/res.txt")
        self.assertEqual(code, 1)
        self.assertIn("unproven " + shard, text)

    def test_empty_results_path_refuses_naming_the_shards(self):
        shard = fs.frontend_shards(self.repo, "HEAD^1", "HEAD")[0]
        code, text = self.run_main("")
        self.assertEqual(code, 1)
        self.assertIn("unproven " + shard, text)

    def test_missing_results_file_refuses(self):
        self.assertEqual(self.run_main(self.repo + "/nope.txt")[0], 1)

    def test_passes_when_every_listed_shard_proven(self):
        shards = fs.frontend_shards(self.repo, "HEAD^1", "HEAD")
        write(self.repo, "res.txt", "".join("frontend %s run 78045993298349 PASS\n" % s for s in shards))
        self.assertEqual(self.run_main(self.repo + "/res.txt")[0], 0)

    def test_no_frontend_change_needs_no_results(self):
        git(self.repo, "checkout", "-q", "-b", "be", "HEAD")
        write(self.repo, "app/backend/other.js", "z\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-qm", "be")
        git(self.repo, "checkout", "-q", "main")
        git(self.repo, "merge", "-q", "--no-ff", "-m", "merge be", "be")
        self.assertEqual(self.run_main("")[0], 0)


if __name__ == "__main__":
    unittest.main()
