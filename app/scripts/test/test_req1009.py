import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import pause_problem


class Req1009(unittest.TestCase):
    def test_flags_a_paused_session(self):
        self.assertEqual(pause_problem("loop PAUSED until later"), ["session paused"])
        self.assertEqual(pause_problem("loop running"), [])
