import re
import subprocess
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
APP = REPO / "app"


def comment_lines(path):
    return [l for l in path.read_text(encoding="utf-8").splitlines() if re.match(r"\s*#(?!!)", l)]


class C172Q17(unittest.TestCase):
    def test_b01_publish_refusal_test_has_no_comments(self):
        self.assertEqual(comment_lines(APP / "agent/tests/unit/ledger_publish_refusal_test.py"), [])

    def test_b05_premerge_gate_has_no_added_conduct_comment(self):
        self.assertNotIn("REQ-0865", (APP / "scripts/premerge-check.sh").read_text(encoding="utf-8"))

    def test_b11_claude_md_eta_rule_has_no_filler_clause(self):
        self.assertNotIn("so it stays unknown", (REPO / "CLAUDE.md").read_text(encoding="utf-8"))

    def test_b13_conduct_check_tail_is_free_for_a_stacked_branch(self):
        src = (APP / "scripts/conduct_check.py").read_text(encoding="utf-8")
        tail = src[src.index('CHECKS["beat_cost_breach"]'):src.index("def violations(")]
        self.assertNotIn("burn_unscouted", tail)
        self.assertNotIn("selfwake_not_scout", tail)


if __name__ == "__main__":
    unittest.main()
