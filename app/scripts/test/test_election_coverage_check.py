import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from election_coverage_check import gaps

T = [{"name": "orders", "category": "TRANSACTIONAL", "primary": True},
     {"name": "customers", "category": "MASTER", "context": True},
     {"name": "regions", "category": "REFERENCE"}]


class ElectionCoverage(unittest.TestCase):
    def test_d_cov_1a_every_business_table_is_primary_or_context(self):
        self.assertEqual(gaps(T, [("orders", "customers"), ("orders", "regions")]), ["regions: silently dropped"])
        ok = [dict(t) for t in T]
        ok[2]["context"] = True
        self.assertEqual(gaps(ok, [("orders", "customers"), ("orders", "regions")]), [])


if __name__ == "__main__":
    unittest.main()
