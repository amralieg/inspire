import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from release_prune import prunable


def rel(n, latest=False):
    return {"tagName": f"v1.5.{n}", "createdAt": f"2026-11-{10 + n:02d}T00:00:00Z", "isLatest": latest}


class DREL1(unittest.TestCase):
    def test_five_or_fewer_releases_offer_no_delete(self):
        self.assertEqual(prunable([rel(i) for i in range(5)]), [])
        self.assertEqual(prunable([rel(i, i == 2) for i in range(3)]), [])

    def test_more_than_five_offers_the_oldest_and_never_the_latest(self):
        rs = [rel(i, i == 0) for i in range(8)]
        self.assertEqual(prunable(rs), ["v1.5.1", "v1.5.2", "v1.5.3"])
        self.assertNotIn("v1.5.0", prunable(rs))


if __name__ == "__main__":
    unittest.main()
