import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from slot_cap_check import main, over_cap


class SlotCap(unittest.TestCase):
    # D-SL-13: the shared test-slot cap is 3, not 8.
    def test_four_live_slots_flagged(self):
        self.assertEqual(over_cap(["a", "b", "c", "d"]), 1)

    def test_three_live_slots_pass(self):
        self.assertEqual(over_cap(["a", "b", "c"]), 0)

    def test_cli_exit_codes(self):
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
            f.write("a\nb\nc\nd\n")
        self.assertEqual(main([f.name]), 1)
        self.assertEqual(main([f.name, "--cap", "8"]), 0)
        os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
