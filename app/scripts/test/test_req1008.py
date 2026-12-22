import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_model_problem


class Req1008(unittest.TestCase):
    def test_flags_a_sweep_not_on_haiku(self):
        self.assertEqual(sweep_model_problem("claude-opus-5-5"), ["sweep ran on claude-opus-5-5, must be haiku"])
        self.assertEqual(sweep_model_problem("claude-haiku-5-5"), [])
