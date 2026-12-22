import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_592(self):
        out = sweep.cache_request({"b": 1, "a": 2}, ["x", "y"])
        self.assertEqual(out[0]["text"], '{"a": 2, "b": 1}')
        self.assertEqual(out[0]["cache_control"], {"type": "ephemeral"})
        self.assertEqual([b.get("cache_control") for b in out[1:]], [None, None])


if __name__ == "__main__":
    unittest.main()
