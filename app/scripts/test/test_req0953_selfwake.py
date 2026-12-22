import json
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import selfwake_check as S

BAD = json.loads('{"branches": [{"name": "infographic", "done": true, "ci_clean": true}], "on_dev": [], "evidence": [], "now": 1300, "merge_deadline": 1300}')
GOOD = json.loads('{"branches": [{"name": "infographic", "done": true, "ci_clean": true}], "on_dev": [], "evidence": [], "handed_to_builder": ["infographic"], "now": 1300, "merge_deadline": 1300}')


class Req0953(unittest.TestCase):
    def test_flags_violation(self):
        self.assertTrue(S.CHECKS["REQ-0953"](BAD))
        self.assertTrue(S.run(BAD))

    def test_passes_compliant_state(self):
        self.assertEqual(S.CHECKS["REQ-0953"](GOOD), [])

    def test_cli_exit_codes(self):
        import tempfile
        for state, want in ((BAD, 1), (GOOD, 0)):
            with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
                json.dump(state, f)
            self.assertEqual(S.main(["x", f.name]), want)
            os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
