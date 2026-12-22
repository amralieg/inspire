import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import gate_problem


class Req1005(unittest.TestCase):
    def test_flags_gate_not_run(self):
        self.assertEqual(gate_problem(["opus800"], []), ["gate opus800 not run"])
        self.assertEqual(gate_problem(["opus800"], ["opus800"]), [])
