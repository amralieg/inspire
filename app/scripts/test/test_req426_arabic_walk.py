import pathlib
import subprocess
import unittest

LW = pathlib.Path(__file__).resolve().parents[1] / "live_walk"


class Req426ArabicWalk(unittest.TestCase):
    def test_the_arabic_walk_spec_is_wired_into_the_aws_walk(self):
        spec = (LW / "wpaws" / "wp_rtl426.mjs").read_text()
        self.assertIn("id: 'REQ-426'", spec)
        self.assertIn("rtl", spec)
        self.assertIn("wpaws/wp_rtl426.mjs", (LW / "wpaws" / "walk_aws.sh").read_text())

    def test_the_walk_spec_parses(self):
        r = subprocess.run(["node", "--check", str(LW / "wpaws" / "wp_rtl426.mjs")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == "__main__":
    unittest.main()
