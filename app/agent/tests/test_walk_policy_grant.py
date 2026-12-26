import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
from walk_policy import refuse_grants


class WalkNeverGrants(unittest.TestCase):
    def test_grant_statement_is_refused(self):
        with self.assertRaises(ValueError):
            refuse_grants("const sql = `GRANT USE SCHEMA ON SCHEMA c.s TO x`;")

    def test_revoke_and_plain_text_pass(self):
        refuse_grants("REVOKE USE CATALOG ON CATALOG c FROM x")
        refuse_grants("the grantee was granted nothing")


if __name__ == "__main__":
    unittest.main()
