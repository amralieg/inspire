import json
import subprocess
import tempfile
import unittest
from pathlib import Path

from test_req294_merge_guard import NB, _commit, _git, guard


def _nb(*cells, indent=1):
    return json.dumps({"cells": [{"cell_type": "code", "source": [l + "\n" for l in c.splitlines()]} for c in cells]}, indent=indent)


def _merge(tmp, base, lane1, lane2, result):
    repo = Path(tmp) / "r"
    (repo / NB).parent.mkdir(parents=True)
    _git(repo, "init", "-q", "-b", "main")
    _commit(repo, base, "base")
    _git(repo, "checkout", "-qb", "lane1")
    _commit(repo, lane1, "lane1")
    _git(repo, "checkout", "-q", "main")
    _git(repo, "checkout", "-qb", "lane2")
    _commit(repo, lane2, "lane2")
    _git(repo, "checkout", "-q", "lane1")
    subprocess.run(["git", "-C", str(repo), "merge", "-q", "--no-commit", "--no-ff", "lane2"], capture_output=True)
    (repo / NB).write_text(result)
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "merge")
    return repo


class DecodedCells(unittest.TestCase):
    def test_a_reserialized_merge_that_keeps_every_cell_line_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = _merge(tmp, _nb("x = 1\nPIN = 0"), _nb("x = 1\nLANE1 = 1\nPIN = 0"), _nb("x = 1\nLANE2 = 2\nPIN = 0"),
                          _nb("x = 1\nLANE1 = 1\nLANE2 = 2\nPIN = 0", indent=4))
            self.assertEqual(guard.main(["--repo", str(repo), NB]), 0)

    def test_a_merge_leaving_a_cell_that_does_not_parse_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = _merge(tmp, _nb("x = 1\nPIN = 0"), _nb("x = 1\nLANE1 = 1\nPIN = 0"), _nb("x = 1\nLANE2 = 2\nPIN = 0"),
                          _nb("x = 1\nLANE1 = 1\nLANE2 = 2\ndef broken(:\nPIN = 0"))
            self.assertEqual(guard.main(["--repo", str(repo), NB]), 1)

    def test_a_merge_dropping_a_lane_cell_line_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = _merge(tmp, _nb("x = 1\nPIN = 0"), _nb("x = 1\nLANE1 = 1\nPIN = 0"), _nb("x = 1\nLANE2 = 2\nPIN = 0"),
                          _nb("x = 1\nLANE2 = 2\nPIN = 0"))
            self.assertEqual(guard.main(["--repo", str(repo), NB]), 1)


if __name__ == "__main__":
    unittest.main()
