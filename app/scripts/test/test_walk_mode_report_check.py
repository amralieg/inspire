import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_mode_report_check import MODES, main, missing_modes


class WalkModeReportCheck(unittest.TestCase):
    def test_a_report_missing_a_mode_or_its_screenshot_is_flagged_and_a_full_one_passes(self):
        full = "\n".join(f"{mode} PASS {mode.split()[0].lower().replace("+", "")}.png" for mode in MODES)
        self.assertEqual(missing_modes(full), [])
        self.assertEqual(missing_modes(full.replace("Accuracy PASS accuracy.png", "Accuracy PASS")), ["Accuracy"])
        self.assertEqual(missing_modes(full.replace("RTL PASS rtl.png", "RTL looked fine rtl.png")), ["RTL"])
        with tempfile.TemporaryDirectory() as shots:
            self.assertEqual(missing_modes(full, shots), MODES)
            open(os.path.join(shots, "ask.png"), "w").close()
            self.assertNotIn("Ask", missing_modes(full, shots))

    def test_the_command_exits_one_with_a_line_per_missing_mode(self):
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as f:
            f.write("Explore PASS explore.png\n")
        try:
            self.assertEqual(main([f.name]), 1)
        finally:
            os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
