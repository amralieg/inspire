import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from release_prune import prune_plan


def rels(n, latest=None):
    return [{"tag": f"v{i}", "created": i, "latest": i == latest} for i in range(1, n + 1)]


class ReleasePrune(unittest.TestCase):
    # REQ-428 / D-REL-1: delete old releases only when there are more than 5.
    def test_five_or_fewer_delete_nothing(self):
        self.assertEqual(prune_plan(rels(5)), [])
        self.assertEqual(prune_plan(rels(3)), [])

    def test_more_than_five_deletes_oldest_down_to_five(self):
        self.assertEqual(prune_plan(rels(7)), ["v1", "v2"])

    def test_latest_is_never_deleted(self):
        self.assertNotIn("v1", prune_plan(rels(7, latest=1)))


if __name__ == "__main__":
    unittest.main()
