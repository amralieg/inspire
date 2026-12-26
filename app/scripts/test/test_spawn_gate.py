import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from spawn_gate import allow_new_builder


class SpawnGate(unittest.TestCase):
    def test_no_new_builder_until_burn_is_under_ceiling(self):
        self.assertFalse(allow_new_builder(22.0))
        self.assertFalse(allow_new_builder(16.0))
        self.assertTrue(allow_new_builder(15.99))
