import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from schema_ask import schema_ask_verdict


class SchemaAsk(unittest.TestCase):
    def test_withdraw_only_when_fix_creates_the_schema(self):
        self.assertEqual(schema_ask_verdict(True), "WITHDRAW")
        self.assertEqual(schema_ask_verdict(False), "KEEP")
