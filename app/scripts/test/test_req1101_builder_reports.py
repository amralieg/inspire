import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import builder_reports


class Req1101(unittest.TestCase):
    def test_done_reports_map_builder_to_sha_and_other_lines_are_ignored(self):
        lines = ["fixa DONE 5340c63e9 (CI 1)", "fixb DONE 2e7745f2d", "ttf MEASURED n=23", "fixc DONE notasha"]
        self.assertEqual(builder_reports(lines), {"fixa": "5340c63e9", "fixb": "2e7745f2d"})
