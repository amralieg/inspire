import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1407(self):
        self.assertEqual(sweep.fixture_fault(["BROWSE"]), "fixture: signed-in user lacks BROWSE")
        self.assertIsNone(sweep.fixture_fault([]))

    def test_req_1407_wired_into_grant_walk_identity(self):
        import grant_walk_identity as g
        self.assertEqual(g.main(["--have", "USE CATALOG,USE SCHEMA,SELECT,READ VOLUME"]), 1)
        self.assertEqual(g.main(["--have", ",".join(g.READ)]), 0)


if __name__ == "__main__":
    unittest.main()
