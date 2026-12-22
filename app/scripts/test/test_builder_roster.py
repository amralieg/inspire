import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from builder_roster import violations


class BuilderRoster(unittest.TestCase):
    def test_req_1459_each_open_row_has_a_builder_named_in_the_beat(self):
        builders = [{"row": "R1", "title": "ft1"}, {"row": "R2", "title": "ft2"}]
        self.assertEqual(violations(["R1", "R2"], builders, "ft1 ft2"), [])
        self.assertEqual(violations(["R1", "R2", "R3"], builders, "ft1"), ["R2: builder not named in the beat", "R3: no builder"])
        self.assertEqual(violations(["R1", "R9"], builders, "ft1", cap=1), [])


if __name__ == "__main__":
    unittest.main()
