import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from lookup_model import model_for


class LookupModel(unittest.TestCase):
    def test_lookups_use_haiku_builds_do_not(self):
        for kind in ("grep", "list", "read_log", "status", "count", "summarise"):
            self.assertEqual(model_for(kind), "haiku")
        self.assertEqual(model_for("build"), "sonnet")
