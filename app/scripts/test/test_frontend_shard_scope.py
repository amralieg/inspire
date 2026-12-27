import pathlib
import subprocess
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import frontend_shard_scope as fs

REPO = str(pathlib.Path(__file__).resolve().parents[3])
BASE, HEAD = "eb84660296^1", "cddd385ca2"


def has_history():
    return subprocess.run(["git", "-C", REPO, "rev-parse", "-q", "--verify", HEAD + "^{commit}"], capture_output=True).returncode == 0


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


@unittest.skipUnless(has_history(), "sb7b commits not in this clone")
class Sb7bScope(unittest.TestCase):
    def test_lists_shard_24(self):
        self.assertIn("24/47", fs.frontend_shards(REPO, BASE, HEAD))

    def test_refuses_with_only_shard_7(self):
        shards = fs.frontend_shards(REPO, BASE, HEAD)
        self.assertIn("24/47", fs.unproven(shards, "frontend 7/47 run 116077533567535 PASS\n"))

    def test_passes_when_every_listed_shard_proven(self):
        shards = fs.frontend_shards(REPO, BASE, HEAD)
        text = "".join("frontend %s run 78045993298349 PASS\n" % s for s in shards)
        self.assertEqual(fs.unproven(shards, text), [])


if __name__ == "__main__":
    unittest.main()
