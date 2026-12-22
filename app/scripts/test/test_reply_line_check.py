import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import reply_line_check


class T(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(reply_line_check.extra_lines('a\nb'), ["reply has 2 lines, send one"])

    def test_keeps(self):
        self.assertEqual(reply_line_check.extra_lines('done, 13/14 live'), [])

    def test_main_exit(self):
        import json, tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({'reply':'a\nb'}, f)
        self.assertEqual(reply_line_check.main(["x", f.name]), 1)
        os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
