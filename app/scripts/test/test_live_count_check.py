import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from live_count_check import shortfall, main


class LiveCountCheck(unittest.TestCase):
    def test_req_1420_below_target_names_the_refill(self):
        self.assertEqual(shortfall(11, 14), ["LIVE 11/14: refill 3 builder(s) now"])
        self.assertEqual(shortfall(14, 14), [])
        self.assertEqual(shortfall(15, 14), [])

    def test_main_exit_code(self):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({"target": 14, "live": ["a"] * 13}, f)
        try:
            self.assertEqual(main(["x", f.name]), 1)
        finally:
            os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
