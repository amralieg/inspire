import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from brief_cleanup_check import main, missing_cleanup_line


class BriefCleanupCheck(unittest.TestCase):
    def test_brief_without_the_cleanup_line_is_flagged(self):
        self.assertTrue(missing_cleanup_line("goal: fix it\nTIME BUDGET: 600s"))

    def test_brief_with_the_cleanup_line_passes(self):
        self.assertFalse(missing_cleanup_line("Delete what you created before you report DONE.\nTIME BUDGET: 600s"))

    def test_main_exit_codes(self):
        with tempfile.TemporaryDirectory() as d:
            bad, good = os.path.join(d, "bad.txt"), os.path.join(d, "good.txt")
            open(bad, "w").write("goal only")
            open(good, "w").write("delete what you created before you report DONE")
            self.assertEqual(main([bad]), 1)
            self.assertEqual(main([good]), 0)


if __name__ == "__main__":
    unittest.main()
