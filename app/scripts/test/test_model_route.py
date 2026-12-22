import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from model_route import route_lookups


class ModelRoute(unittest.TestCase):
    def test_batches_of_three_or_more_go_to_the_scout(self):
        self.assertEqual(route_lookups(3), "scout")
        self.assertEqual(route_lookups(10), "scout")
        self.assertEqual(route_lookups(2), "inline")
